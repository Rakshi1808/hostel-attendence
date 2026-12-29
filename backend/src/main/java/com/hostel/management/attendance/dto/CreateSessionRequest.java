package com.hostel.management.attendance.dto;


import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class CreateSessionRequest {
    @NotNull(message = "hostelId is required")
    private Integer hostelId;

    // Optional: if null, defaults to today / 08:30:00 / 23:59:59
    private LocalDate sessionDate;
    private LocalTime windowStart;
    private LocalTime windowEnd;
}
