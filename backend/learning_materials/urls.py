from django.urls import path
from .views import LearningMaterialListCreateView

urlpatterns = [
    path(
        "learning-materials/",
        LearningMaterialListCreateView.as_view(),
        name="learning_material_list",
    ),
]
