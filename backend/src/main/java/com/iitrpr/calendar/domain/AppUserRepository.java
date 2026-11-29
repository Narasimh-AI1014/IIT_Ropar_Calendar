
package com.iitrpr.calendar.domain;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {

    // Find existing user by email
    Optional<AppUser> findByEmail(String email);


    // JIT: Automatically create a student account if it does not exist
    @Modifying
    @Transactional
    @Query(value = """
        INSERT INTO app_user (email, name, role, active)
        VALUES (:email, :name, 'STUDENT', true)
        ON CONFLICT (email) DO NOTHING
        """, nativeQuery = true)
    int createStudentIfNotExists(
        @Param("email") String email,
        @Param("name") String name
    );


    // JIT: Automatically create a faculty account if it does not exist
    @Modifying
    @Transactional
    @Query(value = """
        INSERT INTO app_user (email, name, role, active)
        VALUES (:email, :name, 'FACULTY', true)
        ON CONFLICT (email) DO NOTHING
        """, nativeQuery = true)
    int createFacultyIfNotExists(
        @Param("email") String email,
        @Param("name") String name
    );


    // Existing method: Count reached students
    @Query(value = """
        SELECT COUNT(DISTINCT u.id)
        FROM app_user u
        WHERE u.role = 'STUDENT' AND u.active = true
          AND (
              :type = 'ALL'
              OR (:type = 'COURSES' AND u.id IN (
                  SELECT user_id
                  FROM enrolment
                  WHERE course_code IN :courseCodes
                    AND status = 'ENRO'
              ))
              OR (:type = 'GROUP' AND (
                  ((COALESCE(:deptCodes, NULL) IS NULL)
                    OR (u.dept_code IN :deptCodes))
                  AND
                  ((COALESCE(:entryYears, NULL) IS NULL)
                    OR (u.entry_year IN :entryYears))
              ))
          )
        """, nativeQuery = true)
    int countReachedStudents(
        @Param("type") String type,
        @Param("courseCodes") List<String> courseCodes,
        @Param("deptCodes") List<String> deptCodes,
        @Param("entryYears") List<Integer> entryYears
    );

}
