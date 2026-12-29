package com.hostel.management.admin;

import com.hostel.management.attendance.dto.CreateSessionRequest;
import com.hostel.management.attendance.dto.SessionResponse;
import com.hostel.management.attendance.entity.AttendanceLog;
import com.hostel.management.attendance.entity.AttendanceSession;
import com.hostel.management.attendance.repository.AttendanceLogRepository;
import com.hostel.management.attendance.repository.AttendanceSessionRepository;
import com.hostel.management.attendance.service.AttendanceService;
import com.hostel.management.common.enums.AccountStatus;
import com.hostel.management.student.dto.StudentCreateRequest;
import com.hostel.management.student.dto.StudentSummaryResponse;
import com.hostel.management.student.entity.Student;
import com.hostel.management.student.exception.StudentNotFoundException;
import com.hostel.management.student.repository.StudentRepository;
import com.hostel.management.student.service.StudentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import com.hostel.management.attendance.dto.AttendanceLogResponse;

@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
public class AdminController {

    private final StudentService studentService;
    private final StudentRepository studentRepository;
    private final AttendanceLogRepository attendanceLogRepository;
    private final AttendanceService attendanceService;
   private final   AttendanceSessionRepository   attendanceSessionRepository;

    // 1. adding a new pre registration for student
    @PostMapping("/students")
    public ResponseEntity<StudentSummaryResponse> createStudent(
            @Valid @RequestBody StudentCreateRequest request) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(studentService.createStudent(request));
    }

    // 2. view all student summary list
    @GetMapping("/students")
    public List<StudentSummaryResponse> getAllStudents() {
        return studentRepository.findAll().stream()
                .map(this::mapToSummary)
                .toList();
    }

    // 3. getting student info with roll number
    @GetMapping("/students/{rollNo}")
    public ResponseEntity<StudentSummaryResponse> getStudent(@PathVariable String rollNo) {
        Student student = studentRepository.findById(rollNo)
                .orElseThrow(() -> new StudentNotFoundException("Student Not Found!"));
        return ResponseEntity.ok(mapToSummary(student));
    }

    // 4. view logs of attendance
    @GetMapping("/attendance")
    public List<AttendanceLogResponse> getAllAttendance() {
        return attendanceLogRepository.findAll().stream()
                .map(this::mapToAttendanceResponse)
                .toList();
    }

    private AttendanceLogResponse mapToAttendanceResponse(AttendanceLog log) {
        Student s = log.getStudent();
        AttendanceSession session = log.getSession();
        return AttendanceLogResponse.builder()
                .id(log.getId())
                .rollNo(s != null ? s.getRollNo() : null)
                .studentName(s != null ? s.getName() : null)
                .sessionId(session != null ? session.getId() : null)
                .sessionDate(session != null ? session.getSessionDate() : null)
                .hostelName(session != null && session.getHostel() != null
                        ? session.getHostel().getName() : null)
                .markedAt(log.getMarkedAt())
                .confidence(log.getConfidence())
                .latitude(log.getLatitude())
                .longitude(log.getLongitude())
                .markedBy(log.getMarkedBy() != null ? log.getMarkedBy().name() : null)
                .build();
    }

    private StudentSummaryResponse mapToSummary(Student s) {
        return StudentSummaryResponse.builder()
                .rollNo(s.getRollNo())
                .name(s.getName())
                .programmeName(s.getProgramme().getProgrammeName())
                .yearOfStudy(s.getYearOfStudy())
                .roomNumber(s.getRoom() != null ? s.getRoom().getRoomNo() : null)
                .accountStatus(s.getAccountStatus())
                .build();
    }
    @PostMapping("/sessions")
    public ResponseEntity<SessionResponse> createSession(
            @Valid @RequestBody CreateSessionRequest request) {
        AttendanceSession session = attendanceService.createOrGetTodaySession(request);

        SessionResponse response = SessionResponse.builder()
                .id(session.getId())
                .hostelId(session.getHostel().getId())
                .hostelName(session.getHostel().getName())
                .sessionDate(session.getSessionDate())
                .windowStart(session.getWindowStart())
                .windowEnd(session.getWindowEnd())
                .build();

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/sessions/{sessionId}/absent")
    public List<StudentSummaryResponse> getAbsentStudents(@PathVariable Integer sessionId) {
        AttendanceSession session = attendanceSessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Session not found"));

        Set<String> presentRollNos = attendanceLogRepository.findBySessionId(sessionId)
                .stream()
                .map(log -> log.getStudent().getRollNo())
                .collect(Collectors.toSet());

        return studentRepository
                .findByRoomHostelIdAndAccountStatus(session.getHostel().getId(), AccountStatus.ACTIVE)
                .stream()
                .filter(s -> !presentRollNos.contains(s.getRollNo()))
                .map(this::mapToSummary)
                .toList();
    }
}