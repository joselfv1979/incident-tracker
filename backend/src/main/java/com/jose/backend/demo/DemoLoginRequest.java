package com.jose.backend.demo;

import com.jose.backend.user.Role;
import jakarta.validation.constraints.NotNull;

public record DemoLoginRequest(@NotNull Role role) {}
