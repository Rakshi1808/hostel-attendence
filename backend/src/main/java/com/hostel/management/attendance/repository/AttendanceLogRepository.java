package com.hostel.management.attendance.repository;

import com.hostel.management.attendance.entity.AttendanceLog;
import io.micrometer.common.KeyValues;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AttendanceLogRepository extends JpaRepository<AttendanceLog,Integer> {
    boolean existsByStudentRollNoAndSessionId(
            String rollNo,
            Integer sessionId
    );


    List<AttendanceLog> findBySessionId(Integer sessionId);
}
