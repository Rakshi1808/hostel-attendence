package com.hostel.management.warden;

import com.hostel.management.attendance.entity.AttendanceSession;
import com.hostel.management.attendance.repository.AttendanceLogRepository;
import com.hostel.management.attendance.repository.AttendanceSessionRepository;
import com.hostel.management.common.enums.AccountStatus;
import com.hostel.management.common.response.ApiResponse;
import com.hostel.management.face.FaceEmbedding;
import com.hostel.management.face.FaceEmbeddingRepository;
import com.hostel.management.student.dto.ActivationGenerateResponse;
import com.hostel.management.student.dto.StudentSummaryResponse;
import com.hostel.management.student.entity.Student;
import com.hostel.management.student.repository.StudentActivationRepository;
import com.hostel.management.student.repository.StudentRepository;
import com.hostel.management.warden.dto.PendingFaceResponse;
import com.hostel.management.common.service.CommonService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.security.core.context.SecurityContextHolder;

@Service
public class WardenService {
    private final StudentRepository studentRepository;
    private final CommonService commonService;
    private final FaceEmbeddingRepository faceEmbeddingRepository;
    private final StudentActivationRepository activationRepository;
    private final AttendanceSessionRepository attendanceSessionRepository;
    private final AttendanceLogRepository attendanceLogRepository;
    private final WardenRepository wardenRepository;

    @Value("${face.service.base-dir:}")
    private String faceServiceBaseDir;

    public WardenService(WardenRepository wardenRepository, StudentRepository studentRepository
    , CommonService commonService, FaceEmbeddingRepository faceEmbeddingRepository,
                         StudentActivationRepository activationRepository,
                         AttendanceSessionRepository attendanceSessionRepository, AttendanceLogRepository attendanceLogRepository
                         )
    {
        this.wardenRepository =  wardenRepository;
        this.studentRepository = studentRepository;
        this.commonService = commonService;
        this.faceEmbeddingRepository = faceEmbeddingRepository;
        this.activationRepository = activationRepository;
        this.attendanceSessionRepository = attendanceSessionRepository;
        this.attendanceLogRepository = attendanceLogRepository;
    }
    @Transactional
    public List<PendingFaceResponse> pendingFaceResponse()
    {
        Warden warden = commonService.getCurrentWarden();
        List<Student> students =
                studentRepository.findByRoomHostelIdAndAccountStatus(warden.getHostel().getId(),
                        AccountStatus.FACE_APPROVAL_PENDING);
        List<PendingFaceResponse> pendingFace = new ArrayList<>();
        for(Student student : students)
        {
           Optional<FaceEmbedding> optionalEmbedding = faceEmbeddingRepository.findByStudentRollNoAndIsActiveTrue(student.getRollNo());
            if(optionalEmbedding.isEmpty())
                continue;
            FaceEmbedding embedding = optionalEmbedding.get();
           pendingFace.add(PendingFaceResponse.builder()
                   .rollNo(student.getRollNo())
                   .name(student.getName())
                   .photoPath(embedding.getPhotoPath())
                   .registeredAt(embedding.getRegisteredAt())
                   .build());

        }

        return pendingFace;
    }

    @Transactional
    public ApiResponse approveFace(String rollNo)
    {
        Student student = studentRepository.findById(rollNo)
                .orElseThrow(() -> new RuntimeException("Student not found"));

        if(student.getAccountStatus() != AccountStatus.FACE_APPROVAL_PENDING)
            throw new RuntimeException("Student is not waiting for approval");

        if(!faceEmbeddingRepository.existsByStudentRollNoAndIsActiveTrue(rollNo))
            throw new RuntimeException("Active face not found");

        student.setAccountStatus(AccountStatus.ACTIVE);
        studentRepository.save(student);

        return ApiResponse.builder()
                .success(true)
                .message("Face approved successfully.")
                .build();
    }

    @Transactional
    public ApiResponse rejectFace(String rollNo)
    {
        Student student = studentRepository.findById(rollNo)
                .orElseThrow(() -> new RuntimeException("Student not found"));

        if(student.getAccountStatus() != AccountStatus.FACE_APPROVAL_PENDING)
            throw new RuntimeException("Student is not waiting for approval");

        FaceEmbedding faceEmbedding = faceEmbeddingRepository
                .findByStudentRollNoAndIsActiveTrue(rollNo)
                .orElseThrow(() -> new RuntimeException("Face not found"));

        faceEmbedding.setIsActive(false);
        faceEmbedding.setDeactivatedAt(LocalDateTime.now());

        faceEmbeddingRepository.save(faceEmbedding);

        student.setAccountStatus(AccountStatus.FACE_PENDING);
        studentRepository.save(student);

        return ApiResponse.builder()
                .success(true)
                .message("Face rejected successfully.")
                .build();
    }

    public List<ActivationGenerateResponse> getPendingActivations() {
        return activationRepository
                .findByActivatedFalseAndExpiresAtAfter(LocalDateTime.now())
                .stream()
                .map(a -> ActivationGenerateResponse.builder()
                        .rollNo(a.getRollNo())
                        .activationCode(a.getActivationCode())
                        .expiresAt(a.getExpiresAt())
                        .build())
                .toList();
    }

    public record PhotoData(Resource resource, String contentType) {}

    // to handle photo

    public PhotoData getFacePhoto(String rollNo) {
        Optional<FaceEmbedding> optionalEmbedding =
                faceEmbeddingRepository.findByStudentRollNoAndIsActiveTrue(rollNo);
        if (optionalEmbedding.isEmpty()) {
            return null;
        }

        String rawPath = optionalEmbedding.get().getPhotoPath();
        if (rawPath == null || rawPath.isBlank()) {
            return null;
        }

        try {
            Path path = Paths.get(rawPath);
            if (!path.isAbsolute() && faceServiceBaseDir != null && !faceServiceBaseDir.isBlank()) {
                path = Paths.get(faceServiceBaseDir).resolve(path);
            }
            path = path.normalize();
            if (!Files.exists(path) || !Files.isReadable(path)) {
                return null;
            }
            Resource resource = new UrlResource(path.toUri());
            String contentType = Files.probeContentType(path);
            if (contentType == null) {
                contentType = "image/jpeg";
            }
            return new PhotoData(resource, contentType);
        } catch (IOException ex) {
            return null;
        }
    }


    public List<StudentSummaryResponse> getMyHostelAbsentStudents(Integer sessionId) {
        // 1. Get the logged-in warden from the JWT security context
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        Warden warden = wardenRepository.findByEmail(username)
                .orElseThrow(() -> new RuntimeException("Warden not found"));

        Integer myHostelId = warden.getHostel().getId();

        // 2. Load the session and verify it belongs to THIS warden's hostel
        AttendanceSession session = attendanceSessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Session not found"));

        if (!session.getHostel().getId().equals(myHostelId)) {
            throw new RuntimeException("Access denied: This session does not belong to your hostel");
        }

        // 3. Find who already marked attendance
        Set<String> presentRollNos = attendanceLogRepository.findBySessionId(sessionId)
                .stream()
                .map(log -> log.getStudent().getRollNo())
                .collect(Collectors.toSet());

        // 4. Return ACTIVE students in this warden's hostel who haven't marked yet
        return studentRepository
                .findByRoomHostelIdAndAccountStatus(myHostelId, AccountStatus.ACTIVE)
                .stream()
                .filter(s -> !presentRollNos.contains(s.getRollNo()))
                .map(s -> StudentSummaryResponse.builder()
                        .rollNo(s.getRollNo())
                        .name(s.getName())
                        .programmeName(s.getProgramme() != null ? s.getProgramme().getProgrammeName() : null)
                        .yearOfStudy(s.getYearOfStudy())
                        .roomNumber(s.getRoom() != null ? s.getRoom().getRoomNo() : null)
                        .accountStatus(s.getAccountStatus())
                        .build())
                .toList();
    }
}
