package com.hostel.management.warden;

import com.hostel.management.attendance.entity.AttendanceSession;
import com.hostel.management.attendance.repository.AttendanceSessionRepository;
import com.hostel.management.common.enums.AccountStatus;
import com.hostel.management.common.response.ApiResponse;
import com.hostel.management.student.dto.ActivationGenerateResponse;
import com.hostel.management.student.repository.StudentActivationRepository;
import com.hostel.management.warden.dto.PendingFaceResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.hostel.management.student.dto.StudentSummaryResponse;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;


@RestController
@RequestMapping("/warden")
public class WardenController {
    private WardenService wardenService;
    private AttendanceSessionRepository attendanceSessionRepository;
    private WardenRepository wardenRepository;


    WardenController(WardenService wardenService,AttendanceSessionRepository attendanceSessionRepository,
                     WardenRepository wardenRepository) {
        this.wardenService = wardenService;
        this.attendanceSessionRepository = attendanceSessionRepository;
        this.wardenRepository = wardenRepository;
    }

    @GetMapping("/faces/pending")
    public List<PendingFaceResponse> pendingFaceResponse()
    {
        return wardenService.pendingFaceResponse();
    }

    @PutMapping("/faces/{rollNo}/approve")
    public ResponseEntity<ApiResponse> approveFace(@PathVariable String rollNo)
    {
        return ResponseEntity.ok(wardenService.approveFace(rollNo));
    }

    @PutMapping("/faces/{rollNo}/reject")
    public ResponseEntity<ApiResponse> rejectFace(@PathVariable String rollNo)
    {
        return ResponseEntity.ok(wardenService.rejectFace(rollNo));
    }

    @GetMapping("/activations/pending")
    public List<ActivationGenerateResponse> getPendingActivations() {
        return wardenService.getPendingActivations();
    }
    // see student photo
    @GetMapping("/faces/{rollNo}/photo")
    public ResponseEntity<Resource> getFacePhoto(@PathVariable String rollNo) {
        WardenService.PhotoData photoData = wardenService.getFacePhoto(rollNo);
        if (photoData == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(photoData.contentType()))
                .body(photoData.resource());
    }


    @GetMapping("/sessions/{sessionId}/absent")
    public List<StudentSummaryResponse> getMyHostelAbsentStudents(@PathVariable Integer sessionId) {
        return wardenService.getMyHostelAbsentStudents(sessionId);
    }



}
