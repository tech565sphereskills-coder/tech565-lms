from rest_framework import serializers


class AnalyticsOverviewResponseSerializer(serializers.Serializer):
    users = serializers.DictField()
    courses = serializers.DictField()
    enrollments = serializers.DictField()
    assignments = serializers.DictField()
    examinations = serializers.DictField()
    certificates = serializers.DictField()
    payments = serializers.DictField()


class AdminDashboardResponseSerializer(serializers.Serializer):
    overview = AnalyticsOverviewResponseSerializer()
    pending_queues = serializers.DictField()
    recent_audit_logs = serializers.ListField(child=serializers.DictField())
