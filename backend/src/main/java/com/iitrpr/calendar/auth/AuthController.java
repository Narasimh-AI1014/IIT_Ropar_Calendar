
package com.iitrpr.calendar.auth;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.iitrpr.calendar.domain.AppUser;
import com.iitrpr.calendar.domain.AppUserRepository;
import com.iitrpr.calendar.errors.BadRequestException;

import jakarta.validation.Valid;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Locale;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private GoogleTokenVerifier googleTokenVerifier;

    @Autowired
    private AppUserRepository appUserRepository;

    @Autowired
    private JwtService jwtService;

    // Portal origins, e.g. https://student.example.com (comma-separated lists allowed).
    // Defaults keep local development on ports 5173 / 5175 / 5176 working.
    @Value("${app.portals.student:http://localhost:5173}")
    private String studentPortals;

    @Value("${app.portals.admin:http://localhost:5175}")
    private String adminPortals;

    @Value("${app.portals.faculty:http://localhost:5176}")
    private String facultyPortals;

    private static boolean matchesPortal(String site, String portals) {
        if (site == null) return false;
        String normalized = site.trim().replaceAll("/+$", "").toLowerCase(Locale.ROOT);
        for (String p : portals.split(",")) {
            String candidate = p.trim().replaceAll("/+$", "").toLowerCase(Locale.ROOT);
            if (!candidate.isEmpty() && candidate.equals(normalized)) return true;
        }
        return false;
    }

    private boolean isStudentPortal(String site) { return matchesPortal(site, studentPortals); }
    private boolean isAdminPortal(String site) { return matchesPortal(site, adminPortals); }
    private boolean isFacultyPortal(String site) { return matchesPortal(site, facultyPortals); }

    @PostMapping("/google")
    public ResponseEntity<Map<String, Object>> loginWithGoogle(
            @Valid @RequestBody LoginRequest loginRequest) {

        // 1. Verify Google ID token
        GoogleIdToken.Payload verifiedPayload =
                googleTokenVerifier.verify(loginRequest.getIdToken());

        // 2. Extract verified Google account information
        String email = verifiedPayload.getEmail();

        if (email == null || email.isBlank()) {
            throw new BadRequestException(
                    "Google account email is missing."
            );
        }

        email = email.trim().toLowerCase(Locale.ROOT);

        String name = (String) verifiedPayload.get("name");

        if (name == null || name.isBlank()) {
            name = email.substring(0, email.indexOf("@"));
        }

        // 3. Identify requested portal
        String requestedSite = loginRequest.getCallingSite();

        if (requestedSite == null || requestedSite.isBlank()) {
            throw new BadRequestException(
                    "Login destination is missing."
            );
        }

        // 4. Find existing user
        AppUser user = appUserRepository.findByEmail(email)
                .orElse(null);

        // 5. Register new Student or Faculty automatically.
        // Admin accounts must already exist in the database.

        if (user == null) {

            if (isStudentPortal(requestedSite)) {

                // Student Portal
                appUserRepository.createStudentIfNotExists(
                        email, name
                );

            } else if (isFacultyPortal(requestedSite)) {

                // Faculty Portal
                appUserRepository.createFacultyIfNotExists(
                        email, name
                );

            } else if (isAdminPortal(requestedSite)) {

                // Admin Portal: no automatic registration
                throw new BadRequestException(
                        "Admin account is not registered. Contact Admin."
                );

            } else {

                throw new BadRequestException(
                        "Invalid login destination."
                );
            }

            // Retrieve newly created account
            user = appUserRepository.findByEmail(email)
                    .orElseThrow(() ->
                            new BadRequestException(
                                    "User account creation failed. Please try again."
                            )
                    );
        }

        // 6. Reject deactivated accounts
        if (!user.isActive()) {
            throw new BadRequestException(
                    "This user account profile has been deactivated."
            );
        }

        // 7. Get role from database
        String assignedRole = user.getRole();

        if (assignedRole == null || assignedRole.isBlank()) {
            throw new BadRequestException(
                    "User account does not have an assigned role."
            );
        }

        // 8. Enforce portal access restrictions
        validateCallingSitePermissions(
                assignedRole,
                requestedSite
        );

        // 9. Generate application JWT
        String systemToken =
                jwtService.generateToken(email, assignedRole);

        // 10. Prepare response
        Map<String, Object> response = new HashMap<>();

        response.put("token", systemToken);
        response.put("role", assignedRole);
        response.put("email", email);
        response.put("name", name);

        return ResponseEntity.ok(response);
    }

    // Existing three-portal authorization rules

    private void validateCallingSitePermissions(
            String role,
            String callingSite) {

        if ("STUDENT".equals(role)
                && !isStudentPortal(callingSite)) {

            throw new BadRequestException(
                    "Access Denied: Student accounts are restricted "
                    + "to the Student dashboard."
            );
        }

        if ("ADMIN".equals(role)
                && !isAdminPortal(callingSite)) {

            throw new BadRequestException(
                    "Access Denied: Admin credentials must login "
                    + "through the dedicated Admin Management."
            );
        }

        if ("FACULTY".equals(role)
                && !isFacultyPortal(callingSite)) {

            throw new BadRequestException(
                    "Access Denied: Faculty credentials must login "
                    + "through the dedicated Faculty Portal."
            );
        }

        if (!"STUDENT".equals(role)
                && !"FACULTY".equals(role)
                && !"ADMIN".equals(role)) {

            throw new BadRequestException(
                    "Access Denied: Invalid user role."
            );
        }
    }
}
