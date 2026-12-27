package com.hostel.management.admin;

import com.hostel.management.attendance.entity.AttendanceLog;
import com.hostel.management.attendance.repository.AttendanceLogRepository;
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

@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
public class AdminController {

    private final StudentService studentService;
    private final StudentRepository studentRepository;
    private final AttendanceLogRepository attendanceLogRepository;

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
    public List<AttendanceLog> getAllAttendance() {
        return attendanceLogRepository.findAll();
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
}