from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import CustomUser, Todo


class CustomUserAdmin(UserAdmin):
    """Custom admin for CustomUser model"""
    model = CustomUser
    list_display = ('phone_number', 'name', 'role', 'is_active', 'is_staff', 'created_at')
    list_filter = ('role', 'is_active', 'is_staff', 'created_at')
    search_fields = ('phone_number', 'name')
    ordering = ('-created_at',)
    
    fieldsets = (
        (None, {'fields': ('phone_number', 'password')}),
        ('Personal Info', {'fields': ('name',)}),
        ('Permissions', {'fields': ('role', 'is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Important dates', {'fields': ('last_login',)}),
    )
    
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('phone_number', 'name', 'password1', 'password2', 'role', 'is_active', 'is_staff'),
        }),
    )


class TodoAdmin(admin.ModelAdmin):
    """Admin for Todo model"""
    list_display = ('title', 'status', 'priority', 'assigned_to', 'created_by', 'due_date', 'created_at')
    list_filter = ('status', 'priority', 'created_at', 'due_date')
    search_fields = ('title', 'description', 'assigned_to__name', 'created_by__name')
    ordering = ('-created_at',)
    raw_id_fields = ('assigned_to', 'created_by')


admin.site.register(CustomUser, CustomUserAdmin)
admin.site.register(Todo, TodoAdmin)
