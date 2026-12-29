package com.hostel.management.security.jwt;

import com.hostel.management.auth.exception.UserNotFoundException;
import com.hostel.management.security.service.CustomUserDetailsService;
import com.hostel.management.student.entity.Student;
import com.hostel.management.student.repository.StudentRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hostel.management.common.response.ApiErrorResponse;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import org.springframework.http.MediaType;

import java.io.IOException;

@Component
public class JwtFilter extends OncePerRequestFilter
{
    private final  JwtService jwtService;
    private  final CustomUserDetailsService customUserDetailsService;

    private final ObjectMapper objectMapper;

    public JwtFilter(JwtService jwtService,
                     CustomUserDetailsService customUserDetailsService,
                     ObjectMapper objectMapper) {
        this.jwtService = jwtService;
        this.customUserDetailsService = customUserDetailsService;
        this.objectMapper = objectMapper;
    }

    // update adding try catch
    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException
    {
        System.out.println("JwtFilter Executed");
        String authHeader = request.getHeader("Authorization");

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String jwt = authHeader.substring(7);
        if (SecurityContextHolder.getContext().getAuthentication() != null) {
            filterChain.doFilter(request, response);
            return;
        }

        try {
            String username = jwtService.extractUsername(jwt);
            UserDetails userDetails = customUserDetailsService.loadUserByUsername(username);

            if (!jwtService.isTokenValid(jwt, userDetails)) {
                writeUnauthorized(response, "Invalid or expired token.");
                return;
            }

            Authentication authentication =
                    new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());

            SecurityContextHolder.getContext().setAuthentication(authentication);
        } catch (ExpiredJwtException ex) {
            writeUnauthorized(response, "Token has expired. Please log in again.");
            return;
        } catch (JwtException | IllegalArgumentException ex) {
            writeUnauthorized(response, "Invalid token.");
            return;
        }

        filterChain.doFilter(request, response);
        System.out.println("JwtFilter Executed");
    }

    private void writeUnauthorized(HttpServletResponse response, String message) throws IOException {
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        ApiErrorResponse error = ApiErrorResponse.builder()
                .status(HttpServletResponse.SC_UNAUTHORIZED)
                .message(message)
                .build();
        response.getWriter().write(objectMapper.writeValueAsString(error));
    }
}

