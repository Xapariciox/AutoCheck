package com.autocheck.vehicle;

/**
 * Perfil de uso del vehículo.
 * <ul>
 *   <li>URBAN     — hasta 20 km/día</li>
 *   <li>MIXED     — ~35 km/día</li>
 *   <li>INTENSIVE — más de 70 km/día</li>
 * </ul>
 * Debe coincidir con el enum PostgreSQL {@code usage_profile}.
 */
public enum UsageProfile {
    URBAN, MIXED, INTENSIVE
}
