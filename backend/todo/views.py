from django.shortcuts import render
from rest_framework import status, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate, get_user_model
from .serializers import (
    UserRegistrationSerializer, 
    UserLoginSerializer,
    UserProfileSerializer,
    AdminUserSerializer,
    ChangePasswordSerializer
)

User = get_user_model()


class IsAdminUser(IsAuthenticated):
    """Custom permission class for admin users"""
    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.role == 'admin'


class IsRegularUser(IsAuthenticated):
    """Custom permission class for regular users"""
    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.role == 'user'


class UserRegistrationView(APIView):
    """API View for user registration"""
    permission_classes = [AllowAny]
    
    def post(self, request):
        serializer = UserRegistrationSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            # Generate JWT tokens
            refresh = RefreshToken.for_user(user)
            return Response({
                'success': True,
                'message': 'User registered successfully',
                'user': {
                    'id': user.id,
                    'name': user.name,
                    'phone_number': user.phone_number,
                    'role': user.role
                },
                'tokens': {
                    'refresh': str(refresh),
                    'access': str(refresh.access_token),
                }
            }, status=status.HTTP_201_CREATED)
        return Response({
            'success': False,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


class UserLoginView(APIView):
    """API View for user login"""
    permission_classes = [AllowAny]
    
    def post(self, request):
        serializer = UserLoginSerializer(data=request.data)
        if serializer.is_valid():
            phone_number = serializer.validated_data['phone_number']
            password = serializer.validated_data['password']
            
            user = authenticate(request, username=phone_number, password=password)
            
            if user is not None:
                if not user.is_active:
                    return Response({
                        'success': False,
                        'error': 'Account is disabled'
                    }, status=status.HTTP_403_FORBIDDEN)
                
                refresh = RefreshToken.for_user(user)
                
                # Add custom claims to token
                refresh['role'] = user.role
                refresh['name'] = user.name
                
                return Response({
                    'success': True,
                    'message': 'Login successful',
                    'user': {
                        'id': user.id,
                        'name': user.name,
                        'phone_number': user.phone_number,
                        'role': user.role
                    },
                    'tokens': {
                        'refresh': str(refresh),
                        'access': str(refresh.access_token),
                    }
                }, status=status.HTTP_200_OK)
            else:
                return Response({
                    'success': False,
                    'error': 'Invalid phone number or password'
                }, status=status.HTTP_401_UNAUTHORIZED)
        return Response({
            'success': False,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


class UserLogoutView(APIView):
    """API View for user logout - blacklist refresh token"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        try:
            refresh_token = request.data.get('refresh')
            if refresh_token:
                token = RefreshToken(refresh_token)
                token.blacklist()
            return Response({
                'success': True,
                'message': 'Logout successful'
            }, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({
                'success': False,
                'error': str(e)
            }, status=status.HTTP_400_BAD_REQUEST)


class UserProfileView(APIView):
    """API View for user profile"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        serializer = UserProfileSerializer(request.user)
        return Response({
            'success': True,
            'user': serializer.data
        }, status=status.HTTP_200_OK)
    
    def put(self, request):
        serializer = UserProfileSerializer(request.user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response({
                'success': True,
                'message': 'Profile updated successfully',
                'user': serializer.data
            }, status=status.HTTP_200_OK)
        return Response({
            'success': False,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


class ChangePasswordView(APIView):
    """API View for changing password"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        if serializer.is_valid():
            user = request.user
            if not user.check_password(serializer.validated_data['old_password']):
                return Response({
                    'success': False,
                    'error': 'Old password is incorrect'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            user.set_password(serializer.validated_data['new_password'])
            user.save()
            return Response({
                'success': True,
                'message': 'Password changed successfully'
            }, status=status.HTTP_200_OK)
        return Response({
            'success': False,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


# ============== USER DASHBOARD VIEWS ==============

class UserDashboardView(APIView):
    """API View for user dashboard - Only accessible by regular users"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        if request.user.role != 'user':
            return Response({
                'success': False,
                'error': 'Access denied. Admin users cannot access user dashboard.'
            }, status=status.HTTP_403_FORBIDDEN)
        
        serializer = UserProfileSerializer(request.user)
        return Response({
            'success': True,
            'message': 'Welcome to User Dashboard',
            'user': serializer.data,
            'dashboard_data': {
                'welcome_message': f'Hello, {request.user.name}!',
                'account_type': 'User Account',
            }
        }, status=status.HTTP_200_OK)


# ============== ADMIN DASHBOARD VIEWS ==============

class AdminDashboardView(APIView):
    """API View for admin dashboard - Only accessible by admin users"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        if request.user.role != 'admin':
            return Response({
                'success': False,
                'error': 'Access denied. Regular users cannot access admin dashboard.'
            }, status=status.HTTP_403_FORBIDDEN)
        
        # Get user statistics
        total_users = User.objects.count()
        total_regular_users = User.objects.filter(role='user').count()
        total_admins = User.objects.filter(role='admin').count()
        active_users = User.objects.filter(is_active=True).count()
        
        serializer = UserProfileSerializer(request.user)
        return Response({
            'success': True,
            'message': 'Welcome to Admin Dashboard',
            'user': serializer.data,
            'dashboard_data': {
                'welcome_message': f'Hello Admin, {request.user.name}!',
                'account_type': 'Admin Account',
                'statistics': {
                    'total_users': total_users,
                    'regular_users': total_regular_users,
                    'admin_users': total_admins,
                    'active_users': active_users
                }
            }
        }, status=status.HTTP_200_OK)


class AdminUserListView(APIView):
    """API View for admin to list all users"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        if request.user.role != 'admin':
            return Response({
                'success': False,
                'error': 'Access denied. Only admins can view all users.'
            }, status=status.HTTP_403_FORBIDDEN)
        
        users = User.objects.all().order_by('-created_at')
        serializer = AdminUserSerializer(users, many=True)
        return Response({
            'success': True,
            'users': serializer.data
        }, status=status.HTTP_200_OK)


class AdminUserDetailView(APIView):
    """API View for admin to view/update/delete specific user"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, user_id):
        if request.user.role != 'admin':
            return Response({
                'success': False,
                'error': 'Access denied.'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            user = User.objects.get(id=user_id)
            serializer = AdminUserSerializer(user)
            return Response({
                'success': True,
                'user': serializer.data
            }, status=status.HTTP_200_OK)
        except User.DoesNotExist:
            return Response({
                'success': False,
                'error': 'User not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def put(self, request, user_id):
        """Admin can update user role and other fields"""
        if request.user.role != 'admin':
            return Response({
                'success': False,
                'error': 'Access denied.'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            user = User.objects.get(id=user_id)
            serializer = AdminUserSerializer(user, data=request.data, partial=True)
            if serializer.is_valid():
                # If changing role to admin, also set is_staff
                if request.data.get('role') == 'admin':
                    serializer.validated_data['is_staff'] = True
                serializer.save()
                return Response({
                    'success': True,
                    'message': 'User updated successfully',
                    'user': serializer.data
                }, status=status.HTTP_200_OK)
            return Response({
                'success': False,
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)
        except User.DoesNotExist:
            return Response({
                'success': False,
                'error': 'User not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def delete(self, request, user_id):
        """Admin can delete users"""
        if request.user.role != 'admin':
            return Response({
                'success': False,
                'error': 'Access denied.'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            user = User.objects.get(id=user_id)
            if user.id == request.user.id:
                return Response({
                    'success': False,
                    'error': 'You cannot delete your own account'
                }, status=status.HTTP_400_BAD_REQUEST)
            user.delete()
            return Response({
                'success': True,
                'message': 'User deleted successfully'
            }, status=status.HTTP_200_OK)
        except User.DoesNotExist:
            return Response({
                'success': False,
                'error': 'User not found'
            }, status=status.HTTP_404_NOT_FOUND)


class TokenRefreshView(APIView):
    """API View to refresh access token"""
    permission_classes = [AllowAny]
    
    def post(self, request):
        try:
            refresh_token = request.data.get('refresh')
            if not refresh_token:
                return Response({
                    'success': False,
                    'error': 'Refresh token is required'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            refresh = RefreshToken(refresh_token)
            return Response({
                'success': True,
                'access': str(refresh.access_token)
            }, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({
                'success': False,
                'error': 'Invalid or expired refresh token'
            }, status=status.HTTP_401_UNAUTHORIZED)


# ============== TODO VIEWS ==============

from .models import Todo
from .serializers import (
    TodoSerializer,
    TodoCreateSerializer,
    TodoStatusUpdateSerializer,
    UserTodoSerializer,
    UserListSerializer
)
from django.core.paginator import Paginator, EmptyPage
from django.db.models import Q


class AdminTodoListCreateView(APIView):
    """API View for admin to list and create todos"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """List all todos with search and pagination"""
        if request.user.role != 'admin':
            return Response({
                'success': False,
                'error': 'Access denied. Only admins can access this.'
            }, status=status.HTTP_403_FORBIDDEN)
        
        # Get query parameters
        search = request.query_params.get('search', '')
        page = request.query_params.get('page', 1)
        page_size = request.query_params.get('page_size', 5)
        status_filter = request.query_params.get('status', '')
        assigned_to = request.query_params.get('assigned_to', '')
        
        # Build query
        todos = Todo.objects.all()
        
        if search:
            todos = todos.filter(
                Q(title__icontains=search) |
                Q(description__icontains=search) |
                Q(assigned_to__name__icontains=search)
            )
        
        if status_filter:
            todos = todos.filter(status=status_filter)
        
        if assigned_to:
            todos = todos.filter(assigned_to_id=assigned_to)
        
        # Pagination
        paginator = Paginator(todos, page_size)
        try:
            page_obj = paginator.page(page)
        except EmptyPage:
            page_obj = paginator.page(paginator.num_pages)
        
        serializer = TodoSerializer(page_obj.object_list, many=True)
        
        return Response({
            'success': True,
            'todos': serializer.data,
            'pagination': {
                'current_page': page_obj.number,
                'total_pages': paginator.num_pages,
                'total_items': paginator.count,
                'has_next': page_obj.has_next(),
                'has_previous': page_obj.has_previous(),
            }
        }, status=status.HTTP_200_OK)
    
    def post(self, request):
        """Create a new todo"""
        if request.user.role != 'admin':
            return Response({
                'success': False,
                'error': 'Access denied. Only admins can create todos.'
            }, status=status.HTTP_403_FORBIDDEN)
        
        serializer = TodoCreateSerializer(data=request.data)
        if serializer.is_valid():
            todo = serializer.save(created_by=request.user)
            return Response({
                'success': True,
                'message': 'Todo created successfully',
                'todo': TodoSerializer(todo).data
            }, status=status.HTTP_201_CREATED)
        
        return Response({
            'success': False,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


class AdminTodoDetailView(APIView):
    """API View for admin to view, update, delete a single todo"""
    permission_classes = [IsAuthenticated]
    
    def get_todo(self, todo_id):
        try:
            return Todo.objects.get(id=todo_id)
        except Todo.DoesNotExist:
            return None
    
    def get(self, request, todo_id):
        """Get a single todo"""
        if request.user.role != 'admin':
            return Response({
                'success': False,
                'error': 'Access denied.'
            }, status=status.HTTP_403_FORBIDDEN)
        
        todo = self.get_todo(todo_id)
        if not todo:
            return Response({
                'success': False,
                'error': 'Todo not found'
            }, status=status.HTTP_404_NOT_FOUND)
        
        serializer = TodoSerializer(todo)
        return Response({
            'success': True,
            'todo': serializer.data
        }, status=status.HTTP_200_OK)
    
    def put(self, request, todo_id):
        """Update a todo"""
        if request.user.role != 'admin':
            return Response({
                'success': False,
                'error': 'Access denied.'
            }, status=status.HTTP_403_FORBIDDEN)
        
        todo = self.get_todo(todo_id)
        if not todo:
            return Response({
                'success': False,
                'error': 'Todo not found'
            }, status=status.HTTP_404_NOT_FOUND)
        
        serializer = TodoCreateSerializer(todo, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response({
                'success': True,
                'message': 'Todo updated successfully',
                'todo': TodoSerializer(todo).data
            }, status=status.HTTP_200_OK)
        
        return Response({
            'success': False,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)
    
    def delete(self, request, todo_id):
        """Delete a todo"""
        if request.user.role != 'admin':
            return Response({
                'success': False,
                'error': 'Access denied.'
            }, status=status.HTTP_403_FORBIDDEN)
        
        todo = self.get_todo(todo_id)
        if not todo:
            return Response({
                'success': False,
                'error': 'Todo not found'
            }, status=status.HTTP_404_NOT_FOUND)
        
        todo.delete()
        return Response({
            'success': True,
            'message': 'Todo deleted successfully'
        }, status=status.HTTP_200_OK)


class AdminGetUsersForAssignment(APIView):
    """API View to get list of regular users for task assignment"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        if request.user.role != 'admin':
            return Response({
                'success': False,
                'error': 'Access denied.'
            }, status=status.HTTP_403_FORBIDDEN)
        
        users = User.objects.filter(role='user', is_active=True)
        serializer = UserListSerializer(users, many=True)
        return Response({
            'success': True,
            'users': serializer.data
        }, status=status.HTTP_200_OK)


# ============== USER TODO VIEWS ==============

class UserTodoListView(APIView):
    """API View for users to list their assigned todos with search and pagination"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """List all todos assigned to the current user"""
        if request.user.role != 'user':
            return Response({
                'success': False,
                'error': 'Access denied. Admins cannot access user todo list.'
            }, status=status.HTTP_403_FORBIDDEN)
        
        # Get query parameters
        search = request.query_params.get('search', '')
        page = request.query_params.get('page', 1)
        page_size = request.query_params.get('page_size', 5)
        status_filter = request.query_params.get('status', '')
        
        # Build query - only get todos assigned to this user
        todos = Todo.objects.filter(assigned_to=request.user)
        
        if search:
            todos = todos.filter(
                Q(title__icontains=search) |
                Q(description__icontains=search)
            )
        
        if status_filter:
            todos = todos.filter(status=status_filter)
        
        # Pagination
        paginator = Paginator(todos, page_size)
        try:
            page_obj = paginator.page(page)
        except EmptyPage:
            page_obj = paginator.page(paginator.num_pages)
        
        serializer = UserTodoSerializer(page_obj.object_list, many=True)
        
        return Response({
            'success': True,
            'todos': serializer.data,
            'pagination': {
                'current_page': page_obj.number,
                'total_pages': paginator.num_pages,
                'total_items': paginator.count,
                'has_next': page_obj.has_next(),
                'has_previous': page_obj.has_previous(),
            }
        }, status=status.HTTP_200_OK)


class UserTodoKanbanView(APIView):
    """API View for users to get todos grouped by status for Kanban board"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get todos grouped by status"""
        if request.user.role != 'user':
            return Response({
                'success': False,
                'error': 'Access denied.'
            }, status=status.HTTP_403_FORBIDDEN)
        
        search = request.query_params.get('search', '')
        
        # Get todos assigned to this user
        todos = Todo.objects.filter(assigned_to=request.user)
        
        if search:
            todos = todos.filter(
                Q(title__icontains=search) |
                Q(description__icontains=search)
            )
        
        # Group by status
        pending = todos.filter(status='pending')
        in_progress = todos.filter(status='in_progress')
        completed = todos.filter(status='completed')
        
        return Response({
            'success': True,
            'kanban': {
                'pending': UserTodoSerializer(pending, many=True).data,
                'in_progress': UserTodoSerializer(in_progress, many=True).data,
                'completed': UserTodoSerializer(completed, many=True).data,
            },
            'counts': {
                'pending': pending.count(),
                'in_progress': in_progress.count(),
                'completed': completed.count(),
                'total': todos.count(),
            }
        }, status=status.HTTP_200_OK)


class UserTodoStatusUpdateView(APIView):
    """API View for users to update todo status only"""
    permission_classes = [IsAuthenticated]
    
    def patch(self, request, todo_id):
        """Update todo status - drag and drop"""
        if request.user.role != 'user':
            return Response({
                'success': False,
                'error': 'Access denied.'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            # Only allow updating todos assigned to this user
            todo = Todo.objects.get(id=todo_id, assigned_to=request.user)
        except Todo.DoesNotExist:
            return Response({
                'success': False,
                'error': 'Todo not found or not assigned to you'
            }, status=status.HTTP_404_NOT_FOUND)
        
        serializer = TodoStatusUpdateSerializer(todo, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response({
                'success': True,
                'message': 'Status updated successfully',
                'todo': UserTodoSerializer(todo).data
            }, status=status.HTTP_200_OK)
        
        return Response({
            'success': False,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)

