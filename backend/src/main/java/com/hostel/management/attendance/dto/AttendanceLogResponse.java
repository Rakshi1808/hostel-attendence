package com.hostel.management.attendance.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AttendanceLogResponse {
    private Integer id;
    private String rollNo;
    private String studentName;
    private Integer sessionId;
    private LocalDate sessionDate;
    private String hostelName;
    private LocalDateTime markedAt;
    private Double confidence;
    private Double latitude;
    private Double longitude;
    private String markedBy;
}