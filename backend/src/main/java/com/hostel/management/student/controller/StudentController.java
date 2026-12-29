package com.hostel.management.student.controller;

import com.hostel.management.student.dto.*;
import com.hostel.management.student.service.StudentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/students")
public class StudentController
{
    private final StudentService studentService;

    public StudentController(StudentService studentService)
    {
        this.studentService = studentService;
    }

    @GetMapping("/me")
    public ResponseEntity<StudentProfileResponse> getMyProfile() {
        return ResponseEntity.ok(studentService.getCurrentStudentProfile());
    }

    // send activation code to warden
    @PostMapping("/activation/{rollNo}")
    public ResponseEntity<String> generateActivationCode(@PathVariable String rollNo) {
        studentService.generateActivationCode(rollNo);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body("Activation code requested. Please ask your warden for the code.");
    }

    @PutMapping("/activation")
    public ResponseEntity<String> loginActivation
            (@Valid @RequestBody StudentActivationRequest studentActivationRequest)
    {
        String response = studentService.loginActivation(studentActivationRequest);
        return ResponseEntity
                .status(HttpStatus.OK)
                .body(response);
    }

    @PutMapping("/profile")
    public ResponseEntity<StudentProfileResponse> studetnProfile
            (@Valid @RequestBody StudentProfileRequest studentProfileRequest)
    {
        StudentProfileResponse response = studentService.studentProfileUpdate(studentProfileRequest);
        return ResponseEntity
                .status(HttpStatus.OK)
                .body(response);
    }


}
