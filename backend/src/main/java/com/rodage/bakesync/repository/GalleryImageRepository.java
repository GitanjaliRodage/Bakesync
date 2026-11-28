package com.rodage.bakesync.repository;

import com.rodage.bakesync.entity.GalleryImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface GalleryImageRepository extends JpaRepository<GalleryImage, Long> {

    List<GalleryImage> findAllByActiveTrue();

    List<GalleryImage> findAllByActiveTrueOrderByDisplayOrderAsc();
}
