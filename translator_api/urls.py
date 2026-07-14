from django.urls import path
from .views import TranslateView, TranslatorPageView

urlpatterns = [
    path('translate/', TranslateView.as_view(), name='translate'),
]

# Separate list for the HTML page route (included at the root, not under /api/)
page_urlpatterns = [
    path('', TranslatorPageView.as_view(), name='translator-page'),
]
