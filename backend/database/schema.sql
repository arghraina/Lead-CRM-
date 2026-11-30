CREATE DATABASE IF NOT EXISTS tracepilot;
USE tracepilot;

DROP TABLE IF EXISTS root_cause_reports;
DROP TABLE IF EXISTS incidents;
DROP TABLE IF EXISTS error_logs;
DROP TABLE IF EXISTS trace_spans;
DROP TABLE IF EXISTS service_dependencies;
DROP TABLE IF EXISTS services;

CREATE TABLE services (
    id INT AUTO_INCREMENT PRIMARY KEY,
    service_name VARCHAR(100) NOT NULL UNIQUE,
    service_type VARCHAR(50) DEFAULT 'backend',
    port INT NULL,
    base_url VARCHAR(255) NULL,
    last_seen_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE service_dependencies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    from_service_id INT NOT NULL,
    to_service_id INT NOT NULL,
    dependency_type VARCHAR(50) DEFAULT 'HTTP',
    call_count INT DEFAULT 1,
    last_seen_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (from_service_id) REFERENCES services(id) ON DELETE CASCADE,
    FOREIGN KEY (to_service_id) REFERENCES services(id) ON DELETE CASCADE,

    UNIQUE KEY unique_dependency (from_service_id, to_service_id, dependency_type)
);

CREATE TABLE trace_spans (
    id INT AUTO_INCREMENT PRIMARY KEY,
    trace_id VARCHAR(100) NOT NULL,
    span_id VARCHAR(100) NOT NULL UNIQUE,
    parent_span_id VARCHAR(100) NULL,

    service_id INT NULL,
    service_name VARCHAR(100) NOT NULL,

    method VARCHAR(20) NULL,
    route_path VARCHAR(255) NULL,
    status_code INT NULL,
    duration_ms INT NULL,

    is_error BOOLEAN DEFAULT FALSE,
    error_message TEXT NULL,

    started_at DATETIME NULL,
    ended_at DATETIME NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL,

    INDEX idx_trace_id (trace_id),
    INDEX idx_service_name (service_name),
    INDEX idx_is_error (is_error)
);

CREATE TABLE error_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    trace_id VARCHAR(100) NULL,

    service_id INT NULL,
    service_name VARCHAR(100) NOT NULL,

    level VARCHAR(20) DEFAULT 'error',
    message TEXT NOT NULL,
    metadata JSON NULL,

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL,

    INDEX idx_logs_trace_id (trace_id),
    INDEX idx_logs_service_name (service_name)
);

CREATE TABLE incidents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    trace_id VARCHAR(100) NULL,
    root_service_name VARCHAR(100) NULL,

    title VARCHAR(255) NOT NULL,
    description TEXT NULL,
    severity VARCHAR(50) DEFAULT 'high',
    status VARCHAR(50) DEFAULT 'open',

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE root_cause_reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    incident_id INT NOT NULL,

    root_service_name VARCHAR(100) NOT NULL,
    confidence_score INT NOT NULL,

    affected_services JSON NULL,
    evidence JSON NULL,
    suggested_fix TEXT NULL,

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE CASCADE
);