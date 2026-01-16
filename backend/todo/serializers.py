from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password

User = get_user_model()


class UserRegistrationSerializer(serializers.ModelSerializer):
    """Serializer for user registration"""
    password = serializers.CharField(
        write_only=True, 
        required=True, 
        validators=[validate_password],
        style={'input_type': 'password'}
    )
    confirm_password = serializers.CharField(
        write_only=True, 
        required=True,
        style={'input_type': 'password'}
    )
    
    class Meta:
        model = User
        fields = ('id', 'name', 'phone_number', 'password', 'confirm_password')
        extra_kwargs = {
            'name': {'required': True},
            'phone_number': {'required': True},
        }
    
    def validate_phone_number(self, value):
        """Validate phone number format"""
        # Remove any spaces or dashes
        cleaned = ''.join(filter(str.isdigit, value))
        if len(cleaned) < 10 or len(cleaned) > 15:
            raise serializers.ValidationError(
                "Phone number must be between 10 and 15 digits."
            )
        return value
    
    def validate(self, attrs):
        """Validate password confirmation"""
        if attrs['password'] != attrs['confirm_password']:
            raise serializers.ValidationError({
                "confirm_password": "Passwords do not match."
            })
        return attrs
    
    def create(self, validated_data):
        """Create new user"""
        validated_data.pop('confirm_password')
        user = User.objects.create_user(
            phone_number=validated_data['phone_number'],
            name=validated_data['name'],
            password=validated_data['password']
        )
        return user


class UserLoginSerializer(serializers.Serializer):
    """Serializer for user login"""
    phone_number = serializers.CharField(required=True)
    password = serializers.CharField(required=True, write_only=True)


class UserProfileSerializer(serializers.ModelSerializer):
    """Serializer for user profile"""
    class Meta:
        model = User
        fields = ('id', 'name', 'phone_number', 'role', 'is_active', 'created_at', 'updated_at')
        read_only_fields = ('id', 'role', 'is_active', 'created_at', 'updated_at')


class AdminUserSerializer(serializers.ModelSerializer):
    """Serializer for admin to manage users"""
    class Meta:
        model = User
        fields = ('id', 'name', 'phone_number', 'role', 'is_active', 'is_staff', 'created_at', 'updated_at')
        read_only_fields = ('id', 'created_at', 'updated_at')


class ChangePasswordSerializer(serializers.Serializer):
    """Serializer for password change"""
    old_password = serializers.CharField(required=True, write_only=True)
    new_password = serializers.CharField(required=True, write_only=True, validators=[validate_password])
    confirm_new_password = serializers.CharField(required=True, write_only=True)
    
    def validate(self, attrs):
        if attrs['new_password'] != attrs['confirm_new_password']:
            raise serializers.ValidationError({
                "confirm_new_password": "New passwords do not match."
            })
        return attrs


# ============== TODO SERIALIZERS ==============

from .models import Todo


class TodoSerializer(serializers.ModelSerializer):
    """Serializer for Todo model - Full access for admin"""
    assigned_to_name = serializers.CharField(source='assigned_to.name', read_only=True)
    created_by_name = serializers.CharField(source='created_by.name', read_only=True)
    
    class Meta:
        model = Todo
        fields = (
            'id', 'title', 'description', 'status', 'priority',
            'assigned_to', 'assigned_to_name', 'created_by', 'created_by_name',
            'due_date', 'created_at', 'updated_at'
        )
        read_only_fields = ('id', 'created_by', 'created_at', 'updated_at')


class TodoCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating Todo - Admin only"""
    class Meta:
        model = Todo
        fields = ('id', 'title', 'description', 'status', 'priority', 'assigned_to', 'due_date')
    
    def validate_assigned_to(self, value):
        if value.role != 'user':
            raise serializers.ValidationError("Can only assign tasks to regular users.")
        return value


class TodoStatusUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating Todo status - User only"""
    class Meta:
        model = Todo
        fields = ('status',)


class UserTodoSerializer(serializers.ModelSerializer):
    """Serializer for User to view their todos"""
    created_by_name = serializers.CharField(source='created_by.name', read_only=True)
    
    class Meta:
        model = Todo
        fields = (
            'id', 'title', 'description', 'status', 'priority',
            'created_by_name', 'due_date', 'created_at', 'updated_at'
        )
        read_only_fields = fields


class UserListSerializer(serializers.ModelSerializer):
    """Simple serializer for listing users (for dropdown in admin)"""
    class Meta:
        model = User
        fields = ('id', 'name', 'phone_number')
