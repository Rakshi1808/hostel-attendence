package com.hostel.management.attendance.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;

@Builder
@Getter
@AllArgsConstructor
@NoArgsConstructor
public class SessionResponse {
    private Integer id;
    private Integer hostelId;
    private String hostelName;
    private LocalDate sessionDate;
    private LocalTime windowStart;
    private LocalTime windowEnd;
}
