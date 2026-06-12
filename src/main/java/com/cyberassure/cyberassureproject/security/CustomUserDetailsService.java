package com.cyberassure.cyberassureproject.security;

import com.cyberassure.cyberassureproject.entity.User;
import com.cyberassure.cyberassureproject.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.*;
import org.springframework.stereotype.Service;

import java.util.List;

//This is where our ROLE_CUSTOMER or ROLE_UNDERWRITER is stored, allowing the @PreAuthorize("hasRole('ADMIN')") annotations to work.
@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

        private final UserRepository userRepository;

        @Override
        public UserDetails loadUserByUsername(String email)
                        throws UsernameNotFoundException {

                // Step 1: Fetch user from DB
                User user = userRepository.findByEmail(email)
                                .orElseThrow(() -> new UsernameNotFoundException("User not found"));

                // Step 2: Convert DB User into Spring Security User
                return new org.springframework.security.core.userdetails.User(
                                user.getEmail(),
                                user.getPasswordHash(),
                                List.of(new SimpleGrantedAuthority(user.getRole().getRoleName())));
        }
}