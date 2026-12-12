# ChatGPT Clone - Mobile App 🚀

Un clon funcional y estéticamente premium de la aplicación móvil de ChatGPT, construido con **React Native (Expo)** para el frontend y **FastAPI (Python)** para el backend.

<p align="center">
  <img src="./frontend/assets/images/image.png" width="300" alt="ChatGPT Clone Demo" />
</p>

## ✨ Características

- **Interfaz de Usuario Premium**: Inicio, Explorar, pestañas y hojas nativas de iOS. Los controles usan Liquid Glass en iOS 26.
- **Animaciones Suaves**: Reanimated anima los cambios de pantalla y la llegada de mensajes.
- **Manejo Inteligente del Teclado**: Ajuste instantáneo del layout para una experiencia de escritura fluida.
- **Backend Robusto**: FastAPI transmite la respuesta de GPT-4o mini por fragmentos.
- **Gestión de Estado Global**: El historial, los proyectos, los borradores y las preferencias se guardan en el dispositivo.

## 🛠️ Tecnologías Utilizadas

### Frontend
- [React Native](https://reactnative.dev/) (Expo)
- [React Navigation](https://reactnavigation.org/)
- [Context API](https://reactjs.org/docs/context.html)
- [Lucide Icons / Expo Vector Icons](https://icons.expo.fyi/)

### Backend
- [Python 3.10+](https://www.python.org/)
- [FastAPI](https://fastapi.tiangolo.com/)
- [OpenAI Python Library](https://github.com/openai/openai-python)
- [Uvicorn](https://www.uvicorn.org/)

## 🚀 Instalación y Uso

### 1. Clonar el repositorio
```bash
git clone https://github.com/tu-usuario/gpt-clone.git
cd gpt-clone
```

### 2. Configuración del Backend
```bash
cd backend
# Crear entorno virtual (opcional)
python -m venv venv
source venv/bin/activate # En Windows: venv\Scripts\activate

# Instalar dependencias
pip install -r requirements.txt

# Configurar .env
# Crea un archivo .env con tu API_KEY de OpenAI:
# API_KEY=tu_api_key_aqui

# Iniciar servidor
uvicorn app:app --reload --port 5000 --host 0.0.0.0
```

### 3. Configuración del Frontend
```bash
cd frontend
# Instalar dependencias
npm ci --legacy-peer-deps

# Configurar .env
# Crea un archivo .env con la IP de tu computadora:
# EXPO_PUBLIC_API_URL=http://TU_IP_LOCAL:5000

# Compilar y abrir el simulador de iOS
npx expo run:ios
```

## Arquitectura

FastAPI recibe el historial de la conversación en `POST /chat`. El cliente móvil solicita `application/x-ndjson` para recibir fragmentos en tiempo real. Los clientes JSON reciben la respuesta completa en `response`.

- `backend/chat/domain.py` define los mensajes y sus roles.
- `backend/chat/application.py` prepara la conversación y define el puerto del modelo.
- `backend/chat/adapters/` conecta el caso de uso con HTTP y OpenAI. `backend/app.py` configura el cliente y su ciclo de vida.
- `frontend/services/` contiene el cliente de streaming, la lectura de adjuntos y el repositorio local de conversaciones.

Para ejecutar las pruebas del backend desde `backend/`, usa `python -m unittest discover -s tests`.

## 📱 Notas de Desarrollo
- Para probar la compilación nativa en un dispositivo físico, asegúrate de que tanto el teléfono como la PC estén en la misma red Wi-Fi y usa la IP local en el archivo `.env` del frontend.
- El servidor de backend debe iniciarse con `--host 0.0.0.0` para permitir conexiones externas.

---
Desarrollado con ❤️ para el portafolio de **Carlos Salazar**.
