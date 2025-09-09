# Overview

This is a Track Fitting Management System designed for Indian Railways to manage and track railway track components like rail joints, fish plates, rail anchors, and tie plates. The system provides QR code scanning capabilities for field staff to quickly access component information, search functionality for looking up specific fittings, and administrative features for managing the track fitting inventory. The application supports both online and offline operations with role-based access control for staff and admin users.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Template Engine**: Jinja2 templates with Flask for server-side rendering
- **UI Framework**: Bootstrap 5 with dark theme for responsive design
- **JavaScript Architecture**: Vanilla JavaScript with class-based organization (TrackFittingApp)
- **QR Code Integration**: HTML5-QRCode library for camera-based scanning
- **Offline Support**: Local storage for offline data caching and operation continuity

## Backend Architecture
- **Web Framework**: Flask (Python) with session-based authentication
- **Application Structure**: Single-file Flask application with modular functions
- **Authentication**: Simple username/password system with hardcoded credentials stored in memory
- **Session Management**: Flask sessions with configurable secret key from environment variables
- **Logging**: Python's built-in logging module configured for debugging

## Data Storage
- **Primary Storage**: JSON file-based system (`data/fittings.json`)
- **Data Structure**: Track fittings with product IDs, types, manufacturing dates, suppliers, locations, and maintenance history
- **File I/O**: Synchronous read/write operations with error handling and logging
- **No Database**: Simple file-based approach suitable for small to medium datasets

## Security and Access Control
- **Role-Based Access**: Two user roles (staff and admin) with different permission levels
- **Session Security**: Environment-configurable secret key for session management
- **Credential Storage**: Hardcoded user credentials (not production-ready)
- **Route Protection**: Session-based route guards for authenticated access

## API Design
- **RESTful Patterns**: Standard HTTP methods for CRUD operations
- **JSON Responses**: API endpoints return JSON for AJAX interactions
- **Error Handling**: Try-catch blocks with appropriate HTTP status codes
- **Route Structure**: Clean URL patterns with Flask's routing decorators

# External Dependencies

## Frontend Libraries
- **Bootstrap 5**: CSS framework with Replit's dark theme variant for consistent UI styling
- **Font Awesome 6.4.0**: Icon library for user interface elements and visual indicators
- **HTML5-QRCode 2.3.8**: JavaScript library for QR code scanning using device cameras

## Backend Dependencies
- **Flask**: Python web framework for HTTP handling, templating, and session management
- **Python Standard Library**: Built-in modules for JSON processing, logging, datetime operations, and OS environment access

## Development Environment
- **Replit Platform**: Cloud-based development environment with integrated hosting
- **Static Asset Serving**: Flask's built-in static file serving for CSS and JavaScript files
- **Template Rendering**: Flask's Jinja2 integration for dynamic HTML generation

## Browser APIs
- **Camera Access**: MediaDevices API for QR code scanning functionality
- **Local Storage**: Browser storage for offline data caching and synchronization
- **Network Status**: Online/offline event listeners for connection state management