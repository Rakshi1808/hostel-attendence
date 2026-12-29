package com.hostel.management.attendance.service;

import com.hostel.management.attendance.dto.AttendanceStatusResponse;
import com.hostel.management.attendance.dto.CreateSessionRequest;
import com.hostel.management.attendance.dto.LocationVerificationResult;
import com.hostel.management.attendance.dto.MarkAttendanceResponse;
import com.hostel.management.attendance.entity.AttendanceLog;
import com.hostel.management.attendance.entity.AttendanceSession;
import com.hostel.management.attendance.entity.MarkedBy;
import com.hostel.management.attendance.location.LocationVerifier;
import com.hostel.management.attendance.repository.AttendanceLogRepository;
import com.hostel.management.attendance.repository.AttendanceSessionRepository;
import com.hostel.management.common.enums.AccountStatus;
import com.hostel.management.common.service.CommonService;
import com.hostel.management.face.FaceEmbedding;
import com.hostel.management.face.FaceEmbeddingRepository;
import com.hostel.management.face.client.FaceClient;
import com.hostel.management.face.dto.VerifyFaceResponse;
import com.hostel.management.hostel.Hostel;
import com.hostel.management.hostel.HostelRepository;
import com.hostel.management.student.entity.Student;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Optional;

@Service
public class AttendanceService {

    private final AttendanceSessionRepository attendanceSessionRepository;
    private final AttendanceLogRepository attendanceLogRepository;
    private final CommonService commonService;
    private final LocationVerifier locationVerifier;
    private final FaceClient    faceClient;
    private final FaceEmbeddingRepository faceEmbeddingRepository;
    private final HostelRepository hostelRepository;
    @Value("${face.verification.threshold}")
    private float faceVerificationThreshold;

    public AttendanceService (AttendanceSessionRepository attendanceSessionRepository,
                              AttendanceLogRepository attendanceLogRepository, CommonService commonService,
                              LocationVerifier locationVerifier, FaceClient faceClient,
                              FaceEmbeddingRepository faceEmbeddingRepository, HostelRepository hostelRepository)
    {
        this.attendanceSessionRepository=attendanceSessionRepository;
        this.attendanceLogRepository=attendanceLogRepository;
        this.commonService=commonService;
        this.locationVerifier=locationVerifier;
        this.faceClient=faceClient;
        this.faceEmbeddingRepository=faceEmbeddingRepository;
        this.hostelRepository = hostelRepository;
    }

    public AttendanceStatusResponse checkAttendanceEligibility() {
        Student student = commonService.getCurrentStudent();

        if (student.getAccountStatus() != AccountStatus.ACTIVE) {
            return AttendanceStatusResponse.builder()
                    .eligible(false)
                    .message("Student account is not active")
                    .build();
        }

        Hostel hostel = student.getRoom().getHostel();

        Optional<AttendanceSession> optionalSession = attendanceSessionRepository
                .findBySessionDateAndHostelId(LocalDate.now(), hostel.getId());

        if (optionalSession.isEmpty()) {
            return AttendanceStatusResponse.builder()
                    .eligible(false)
                    .message("No attendance session scheduled for today")
                    .build();
        }

        AttendanceSession session = optionalSession.get();

        LocalTime now = LocalTime.now();

        if (now.isBefore(session.getWindowStart())
                || now.isAfter(session.getWindowEnd())) {

            return AttendanceStatusResponse.builder()
                    .eligible(false)
                    .message("Attendance window is closed")
                    .build();
        }

        if (attendanceLogRepository.existsByStudentRollNoAndSessionId(
                student.getRollNo(),
                session.getId())) {

            return AttendanceStatusResponse.builder()
                    .eligible(false)
                    .message("Attendance already marked")
                    .build();
        }

        return AttendanceStatusResponse.builder()
                .eligible(true)
                .message("Attendance is available")
                .build();
    }
    public AttendanceSession createOrGetTodaySession(CreateSessionRequest request) {
        if (request.getWindowStart() == null || request.getWindowEnd() == null) {
            throw new IllegalArgumentException("windowStart and windowEnd are required");
        }
        if (!request.getWindowStart().isBefore(request.getWindowEnd())) {
            throw new IllegalArgumentException("windowStart must be before windowEnd");
        }

        Hostel hostel = hostelRepository.findById(request.getHostelId())
                .orElseThrow(() -> new RuntimeException("Hostel not found: " + request.getHostelId()));

        LocalDate date = (request.getSessionDate() != null)
                ? request.getSessionDate()
                : LocalDate.now();

        return attendanceSessionRepository
                .findBySessionDateAndHostelId(date, hostel.getId())
                .orElseGet(() -> {
                    AttendanceSession session = AttendanceSession.builder()
                            .sessionDate(date)
                            .windowStart(request.getWindowStart())
                            .windowEnd(request.getWindowEnd())
                            .hostel(hostel)
                            .createdAt(LocalDateTime.now())
                            .build();

                    return attendanceSessionRepository.save(session);
                });
    }

    @Transactional
    public MarkAttendanceResponse markAttendance(
            MultipartFile photo,
            Double latitude,
            Double longitude) {

        // 1. Get current student
        Student student = commonService.getCurrentStudent();

        // 2. Validate student
        if (student.getAccountStatus() != AccountStatus.ACTIVE) {
            return MarkAttendanceResponse.builder()
                    .success(false)
                    .message("Student account is not active")
                    .build();
        }

        // 3. Validate photo
        if (photo == null || photo.isEmpty()) {
            return MarkAttendanceResponse.builder()
                    .success(false)
                    .message("Photo is required")
                    .build();
        }

        // 4. Validate location data
        if (latitude == null || longitude == null) {
            return MarkAttendanceResponse.builder()
                    .success(false)
                    .message("Location is required")
                    .build();
        }

        // 5. Get today's attendance session
        // 5. Get today's attendance session
        Optional<AttendanceSession> optionalSession = attendanceSessionRepository
                .findBySessionDateAndHostelId(
                        LocalDate.now(),
                        student.getRoom().getHostel().getId()
                );

        if (optionalSession.isEmpty()) {
            return MarkAttendanceResponse.builder()
                    .success(false)
                    .message("No attendance session scheduled for today")
                    .build();
        }

        AttendanceSession session = optionalSession.get();

        // 6. Check attendance window
        LocalTime now = LocalTime.now();

        if (now.isBefore(session.getWindowStart())
                || now.isAfter(session.getWindowEnd())) {

            return MarkAttendanceResponse.builder()
                    .success(false)
                    .message("Attendance window is closed")
                    .build();
        }

        // 7. Check duplicate attendance
        if (attendanceLogRepository.existsByStudentRollNoAndSessionId(
                student.getRollNo(),
                session.getId())) {

            return MarkAttendanceResponse.builder()
                    .success(false)
                    .message("Attendance already marked")
                    .build();
        }

        // 8. Verify student's location
        LocationVerificationResult locationResult =
                locationVerifier.verify(
                        student,
                        latitude,
                        longitude
                );

        if (!locationResult.isValid()) {
            return MarkAttendanceResponse.builder()
                    .success(false)
                    .message(locationResult.getMessage())
                    .build();
        }

        // 9. Get active face embedding
        FaceEmbedding embedding =
                faceEmbeddingRepository
                        .findByStudentRollNoAndIsActiveTrue(
                                student.getRollNo()
                        )
                        .orElseThrow(() ->
                                new RuntimeException("Active face not found"));

        // 10. Verify face using Python service
        VerifyFaceResponse response =
                faceClient.verifyFace(
                        photo,
                        student.getRollNo(),
                        embedding.getEmbedding()
                );

        // 11. Check confidence threshold
        if (!response.isSuccess()
                || response.getConfidence() < faceVerificationThreshold) {

            return MarkAttendanceResponse.builder()
                    .success(false)
                    .message(response.getMessage() != null
                            ? response.getMessage()
                            : "Face verification failed")
                    .build();
        }

        // 12. Create attendance log
        AttendanceLog attendanceLog = AttendanceLog.builder()
                .student(student)
                .session(session)
                .confidence((double) response.getConfidence())
                .latitude(latitude)
                .longitude(longitude)
                .markedAt(LocalDateTime.now())
                .markedBy(MarkedBy.STUDENT)
                .build();

        // 13. Save attendance
        attendanceLogRepository.save(attendanceLog);

        // 14. Return success
        return MarkAttendanceResponse.builder()
                .success(true)
                .message("Attendance marked successfully")
                .build();
    }
}
