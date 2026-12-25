package com.autocheck.odometer;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface OdometerReadingRepository extends JpaRepository<OdometerReading, UUID> {

    /** Todas las lecturas de un vehículo ordenadas de más reciente a más antigua (por fecha real). */
    List<OdometerReading> findByVehicleIdOrderByReadAtDescCreatedAtDesc(UUID vehicleId);

    /** Última lectura real del vehículo (la más reciente por fecha de lectura). */
    @Query("""
        SELECT o FROM OdometerReading o
        WHERE o.vehicle.id = :vehicleId
        ORDER BY o.readAt DESC, o.createdAt DESC
        LIMIT 1
        """)
    Optional<OdometerReading> findLatestByVehicleId(UUID vehicleId);
}
