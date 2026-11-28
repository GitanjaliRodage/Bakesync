package com.rodage.bakesync.repository;

import com.rodage.bakesync.entity.MediaAsset;
import com.rodage.bakesync.enums.MediaKind;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MediaAssetRepository extends JpaRepository<MediaAsset, Long> {

    Optional<MediaAsset> findByStoredFilename(String storedFilename);

    List<MediaAsset> findByKind(MediaKind kind);

    List<MediaAsset> findAllByKindOrderByCreatedAtDesc(MediaKind kind);

    List<MediaAsset> findByCreatedById(Long createdById);
}
