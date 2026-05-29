from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from datetime import datetime
import os

base_dir = os.path.dirname(os.path.abspath(__file__))
frontend_dir = os.path.normpath(os.path.join(base_dir, '..', 'frontend'))
# serve frontend static files from Flask for local demo
app = Flask(__name__, static_folder=frontend_dir, static_url_path='')
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(base_dir, 'collabsphere.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = os.environ.get('CS_JWT_SECRET', 'dev-secret-change-me')

db = SQLAlchemy(app)
jwt = JWTManager(app)
CORS(app)


class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(128), nullable=False)


class Project(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    owner_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    owner = db.relationship('User')


class ProjectMember(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(db.Integer, db.ForeignKey('project.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    user = db.relationship('User')
    project = db.relationship('Project')


class Task(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(db.Integer, db.ForeignKey('project.id'), nullable=False)
    name = db.Column(db.String(300), nullable=False)
    status = db.Column(db.String(50), default='pending')
    assignee_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=True)
    due_date = db.Column(db.DateTime, nullable=True)
    description = db.Column(db.Text, nullable=True)
    project = db.relationship('Project')


class Notification(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    message = db.Column(db.String(500), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


def init_db():
    with app.app_context():
        db.create_all()


@app.route('/api/signup', methods=['POST'])
def signup():
    data = request.get_json() or {}
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')

    if not username or not email or not password:
        return jsonify({'msg': 'Missing fields'}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({'msg': 'Email already registered'}), 400

    user = User(username=username, email=email, password_hash=generate_password_hash(password))
    db.session.add(user)
    db.session.commit()

    return jsonify({'msg': 'User created'}), 201


@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({'msg': 'Missing fields'}), 400

    user = User.query.filter_by(email=email).first()

    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({'msg': 'Bad credentials'}), 401

    access_token = create_access_token(identity=str(user.id))

    return jsonify({'access_token': access_token, 'user': {'id': user.id, 'username': user.username, 'email': user.email}})


def user_is_member(user_id, project_id):
    try:
        user_id = int(user_id)
    except Exception:
        return False
    project = Project.query.get(project_id)
    if not project:
        return False
    if project.owner_id == user_id:
        return True
    member = ProjectMember.query.filter_by(project_id=project_id, user_id=user_id).first()
    return bool(member)


@app.route('/api/projects', methods=['POST'])
@jwt_required()
def create_project():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    name = data.get('name')
    if not name:
        return jsonify({'msg': 'Missing project name'}), 400

    project = Project(name=name, owner_id=user_id)
    db.session.add(project)
    db.session.commit()

    # add owner as member
    pm = ProjectMember(project_id=project.id, user_id=user_id)
    db.session.add(pm)
    db.session.commit()

    return jsonify({'msg': 'Project created', 'project': {'id': project.id, 'name': project.name}}), 201


@app.route('/api/projects', methods=['GET'])
@jwt_required()
def list_projects():
    user_id = int(get_jwt_identity())
    owned = Project.query.filter_by(owner_id=user_id).all()
    member_rows = ProjectMember.query.filter_by(user_id=user_id).all()
    member_projects = [m.project for m in member_rows if m.project not in owned]

    projects = []
    for p in owned + member_projects:
        projects.append({'id': p.id, 'name': p.name, 'owner_id': p.owner_id})

    return jsonify({'projects': projects})


@app.route('/api/projects/<int:project_id>', methods=['GET'])
@jwt_required()
def get_project(project_id):
    user_id = int(get_jwt_identity())
    if not user_is_member(user_id, project_id):
        return jsonify({'msg': 'Forbidden'}), 403

    project = Project.query.get_or_404(project_id)
    members = ProjectMember.query.filter_by(project_id=project_id).all()
    tasks = Task.query.filter_by(project_id=project_id).all()

    return jsonify({
        'id': project.id,
        'name': project.name,
        'owner_id': project.owner_id,
        'members': [{'id': m.user.id, 'username': m.user.username, 'email': m.user.email} for m in members],
        'tasks': [{'id': t.id, 'name': t.name, 'status': t.status, 'assignee_id': t.assignee_id, 'due_date': t.due_date.isoformat() if t.due_date else None, 'description': t.description} for t in tasks]
    })


@app.route('/api/projects/<int:project_id>/members', methods=['POST'])
@jwt_required()
def add_member(project_id):
    user_id = int(get_jwt_identity())
    project = Project.query.get_or_404(project_id)
    if project.owner_id != user_id:
        return jsonify({'msg': 'Only owner can add members'}), 403

    data = request.get_json() or {}
    email = data.get('email')
    if not email:
        return jsonify({'msg': 'Email required'}), 400

    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({'msg': 'User not found'}), 404

    if ProjectMember.query.filter_by(project_id=project_id, user_id=user.id).first():
        return jsonify({'msg': 'Already a member'}), 400

    pm = ProjectMember(project_id=project_id, user_id=user.id)
    db.session.add(pm)
    db.session.commit()

    return jsonify({'msg': 'Member added', 'member': {'id': user.id, 'email': user.email}}), 201


@app.route('/api/projects/<int:project_id>/tasks', methods=['POST'])
@jwt_required()
def create_task(project_id):
    user_id = int(get_jwt_identity())
    if not user_is_member(user_id, project_id):
        return jsonify({'msg': 'Forbidden'}), 403

    data = request.get_json() or {}
    name = data.get('name')
    assignee_id = data.get('assignee_id')
    due_date_raw = data.get('due_date')
    description = data.get('description')

    if not name:
        return jsonify({'msg': 'Missing task name'}), 400

    due_date = None
    if due_date_raw:
        try:
            due_date = datetime.fromisoformat(due_date_raw)
        except Exception:
            due_date = None

    task = Task(project_id=project_id, name=name, assignee_id=assignee_id, due_date=due_date, description=description)
    db.session.add(task)
    db.session.commit()

    # create a simple notification for assignee
    if assignee_id:
        user = User.query.get(assignee_id)
        if user:
            note = Notification(user_id=assignee_id, message=f'You were assigned task "{task.name}" in project {project_id}')
            db.session.add(note)
            db.session.commit()

    return jsonify({'msg': 'Task created', 'task': {'id': task.id, 'name': task.name, 'status': task.status}}), 201


@app.route('/api/projects/<int:project_id>/tasks/<int:task_id>', methods=['PUT'])
@jwt_required()
def update_task(project_id, task_id):
    user_id = int(get_jwt_identity())
    if not user_is_member(user_id, project_id):
        return jsonify({'msg': 'Forbidden'}), 403

    task = Task.query.filter_by(id=task_id, project_id=project_id).first_or_404()
    data = request.get_json() or {}
    status = data.get('status')
    assignee_id = data.get('assignee_id')
    due_date_raw = data.get('due_date')
    description = data.get('description')

    if status:
        if status not in ('pending', 'in_progress', 'completed'):
            return jsonify({'msg': 'Invalid status'}), 400
        task.status = status

    if assignee_id is not None:
        task.assignee_id = assignee_id

    if due_date_raw:
        try:
            task.due_date = datetime.fromisoformat(due_date_raw)
        except Exception:
            pass

    if description is not None:
        task.description = description
    db.session.commit()

    return jsonify({'msg': 'Task updated', 'task': {'id': task.id, 'status': task.status}})


@app.route('/api/projects/<int:project_id>/tasks/<int:task_id>', methods=['DELETE'])
@jwt_required()
def delete_task(project_id, task_id):
    user_id = get_jwt_identity()
    if not user_is_member(user_id, project_id):
        return jsonify({'msg': 'Forbidden'}), 403

    task = Task.query.filter_by(id=task_id, project_id=project_id).first_or_404()
    db.session.delete(task)
    db.session.commit()

    return jsonify({'msg': 'Task deleted'})


@app.route('/')
def index():
    return app.send_static_file('login.html')


if __name__ == '__main__':
    init_db()
    app.run(host='0.0.0.0', port=5000, debug=True)
