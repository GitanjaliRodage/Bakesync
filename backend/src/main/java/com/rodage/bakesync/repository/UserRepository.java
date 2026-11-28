package com.rodage.bakesync.repository;

import com.rodage.bakesync.entity.User;
import com.rodage.bakesync.enums.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    Optional<User> findByPhone(String phone);

    List<User> findByRole(Role role);

    long countByRole(Role role);

    List<User> findAllByActiveTrue();

    List<User> findAllByActiveTrueAndRole(Role role);
}
