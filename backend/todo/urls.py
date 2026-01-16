from django.urls import path
from .views import (
    UserRegistrationView,
    UserLoginView,
    UserLogoutView,
    UserProfileView,
    ChangePasswordView,
    UserDashboardView,
    AdminDashboardView,
    AdminUserListView,
    AdminUserDetailView,
    TokenRefreshView,
    # Todo views
    AdminTodoListCreateView,
    AdminTodoDetailView,
    AdminGetUsersForAssignment,
    UserTodoListView,
    UserTodoKanbanView,
    UserTodoStatusUpdateView,
)

urlpatterns = [
    # Authentication endpoints
    path('auth/register/', UserRegistrationView.as_view(), name='register'),
    path('auth/login/', UserLoginView.as_view(), name='login'),
    path('auth/logout/', UserLogoutView.as_view(), name='logout'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    
    # User profile endpoints
    path('user/profile/', UserProfileView.as_view(), name='user_profile'),
    path('user/change-password/', ChangePasswordView.as_view(), name='change_password'),
    
    # User dashboard endpoint
    path('user/dashboard/', UserDashboardView.as_view(), name='user_dashboard'),
    
    # User todo endpoints
    path('user/todos/', UserTodoListView.as_view(), name='user_todo_list'),
    path('user/todos/kanban/', UserTodoKanbanView.as_view(), name='user_todo_kanban'),
    path('user/todos/<int:todo_id>/status/', UserTodoStatusUpdateView.as_view(), name='user_todo_status'),
    
    # Admin dashboard endpoints
    path('admin/dashboard/', AdminDashboardView.as_view(), name='admin_dashboard'),
    path('admin/users/', AdminUserListView.as_view(), name='admin_user_list'),
    path('admin/users/<int:user_id>/', AdminUserDetailView.as_view(), name='admin_user_detail'),
    path('admin/users/assignable/', AdminGetUsersForAssignment.as_view(), name='admin_assignable_users'),
    
    # Admin todo endpoints
    path('admin/todos/', AdminTodoListCreateView.as_view(), name='admin_todo_list'),
    path('admin/todos/<int:todo_id>/', AdminTodoDetailView.as_view(), name='admin_todo_detail'),
]
