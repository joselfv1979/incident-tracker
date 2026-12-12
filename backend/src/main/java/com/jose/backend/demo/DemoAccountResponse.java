package com.jose.backend.demo;

import com.jose.backend.user.Role;

public record DemoAccountResponse(Role role, String name) {}
