package com.hostel.management.face.controller;

import com.hostel.management.face.dto.FaceRegistrationResponse;

import com.hostel.management.face.service.FaceService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/face")
@RequiredArgsConstructor
public class FaceController {

    private final FaceService faceService;

    @PostMapping(
            value = "/register",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<FaceRegistrationResponse> registerFace(
            @RequestPart("photo") MultipartFile photo) {

        return ResponseEntity.ok(
                faceService.registerFace(photo)
        );
    }
}