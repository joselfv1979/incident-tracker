package com.jose.backend.demo;

import com.jose.backend.auth.LoginResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/demo")
@Tag(name = "Demo", description = "Demo mode: sample data and one-click access")
public class DemoController {

    private final DemoService demoService;

    public DemoController(DemoService demoService) {
        this.demoService = demoService;
    }

    @GetMapping("/status")
    @Operation(summary = "Say whether the demo mode is on and which accounts it offers")
    @SecurityRequirements
    public DemoStatusResponse status() {
        return demoService.status();
    }

    @PostMapping("/login")
    @Operation(
            summary = "Log in as one of the demo accounts",
            description = "Only exists in demo mode: it answers 404 otherwise.")
    @SecurityRequirements
    @ApiResponse(responseCode = "404", description = "The demo mode is off")
    @ApiResponse(
            responseCode = "429",
            description = "Too many requests. The Retry-After header says how many seconds to wait")
    public LoginResponse login(@Valid @RequestBody DemoLoginRequest request) {
        return demoService.login(request.role());
    }
}
