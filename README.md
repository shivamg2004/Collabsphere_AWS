# CollabSphere 🚀

A full-stack collaboration and project management platform. Manage projects, assign tasks, and collaborate with team members in real-time.

## Features

- **User Authentication**: Sign up, login, and JWT-based session management
- **Project Management**: Create and manage projects with multiple team members
- **Task Management**: Create tasks, assign them, update status, and delete
- **Team Collaboration**: Invite team members to projects
- **Responsive Frontend**: HTML/CSS/JavaScript frontend with modern UI
- **RESTful API**: Comprehensive Flask-based REST API

## Tech Stack

- **Backend**: Flask, Flask-SQLAlchemy, Flask-JWT-Extended, Flask-CORS
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Database**: SQLite (local), MySQL/RDS (production)
- **Authentication**: JWT (JSON Web Tokens)

## Project Structure

```
collabsphere/
├── backend/               # Flask API server
│   ├── app.py            # Main Flask application & API endpoints
│   └── collabsphere.db   # SQLite database (local development)
├── frontend/             # Static frontend files
│   ├── dashboard.html    # Project dashboard
│   ├── login.html        # Login page
│   ├── signup.html       # Sign up page
│   ├── css/
│   │   └── style.css     # Frontend styles
│   └── js/
│       ├── auth.js       # Authentication logic
│       └── project_api.js # API client for projects
├── js/                   # Shared JavaScript utilities
│   ├── auth.js
│   ├── project_api.js
│   └── project.js
├── css/                  # Shared CSS
├── requirements.txt      # Python dependencies
└── README.md            # This file
```

## Quick Start (Local Development)

### Prerequisites
- Python 3.7+
- Git

### Setup & Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/collabsphere.git
   cd collabsphere
   ```

2. **Create a Python virtual environment and install dependencies**
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Run the backend API**
   ```bash
   cd backend
   python app.py
   ```
   The API will be available at `http://localhost:5000`

5. **Open the frontend**
   - Navigate to `http://localhost:5000` in your browser
   - Or directly open `frontend/signup.html` if serving locally

## API Endpoints

### Authentication
- `POST /api/signup` - Register a new user
  - Body: `{username, email, password}`
- `POST /api/login` - Login user
  - Body: `{email, password}`
  - Returns: `{access_token}`

### Projects
- `GET /api/projects` - List all user's projects
- `POST /api/projects` - Create a new project
  - Body: `{name}`
- `GET /api/projects/<id>` - Get project details with tasks
- `POST /api/projects/<id>/members` - Add team member
  - Body: `{email}`

### Tasks
- `POST /api/projects/<id>/tasks` - Create a task
  - Body: `{name}`
- `PUT /api/projects/<id>/tasks/<task_id>` - Update task status
  - Body: `{status}`
- `DELETE /api/projects/<id>/tasks/<task_id>` - Delete a task

## Environment Variables

- `CS_JWT_SECRET` - JWT secret key (default: 'dev-secret-change-me' for development)
- `SQLALCHEMY_DATABASE_URI` - Database connection string (default: SQLite local DB)

## Database Models

### User
- `id` (Integer, Primary Key)
- `username` (String)
- `email` (String, Unique)
- `password_hash` (String)

### Project
- `id` (Integer, Primary Key)
- `name` (String)
- `owner_id` (Foreign Key to User)

### ProjectMember
- `id` (Integer, Primary Key)
- `project_id` (Foreign Key to Project)
- `user_id` (Foreign Key to User)

### Task
- `id` (Integer, Primary Key)
- `project_id` (Foreign Key to Project)
- `name` (String)
- `status` (String, default: 'pending')
- `assignee_id` (Foreign Key to User, nullable)
- `due_date` (DateTime, nullable)

## Deployment

### Local Deployment
```bash
python backend/app.py
```

### AWS Deployment
1. **Frontend**: Host as S3 static website
2. **Backend**: Run Flask on EC2 instance (or containerize with Docker for ECS)
3. **Database**: Use Amazon RDS with MySQL
4. **Configuration**:
   - Set `SQLALCHEMY_DATABASE_URI` to RDS endpoint
   - Set `CS_JWT_SECRET` environment variable
   - Configure CORS origins in Flask app
   - Open port 5000 (or use reverse proxy on 80/443)

### Docker Deployment (Optional)
```dockerfile
FROM python:3.9-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["python", "backend/app.py"]
```

## Development Notes

- **Local Database**: SQLite is used for quick setup (`backend/collabsphere.db`)
- **CORS**: Enabled for all origins in development
- **JWT Secret**: Change `CS_JWT_SECRET` for production
- **Static Files**: Frontend served from Flask in development

## Future Enhancements

- [ ] Real-time notifications
- [ ] File uploads for projects
- [ ] Task comments and discussions
- [ ] User roles and permissions
- [ ] Calendar view for tasks
- [ ] Mobile app
- [ ] Docker support

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For issues, questions, or suggestions, please open an GitHub issue or contact us.

---

**Happy collaborating! 🎉**
