FROM python:3.12-slim

WORKDIR /app

COPY index.html styles.css trees.js qr.js config.js app.js favicon.svg manifest.webmanifest server.py ./

ENV HOST=0.0.0.0
ENV PORT=8080
ENV JUNGLE_DB_PATH=/data/jungle.db
ENV CORS_ORIGIN=*

VOLUME ["/data"]
EXPOSE 8080

CMD ["python3", "server.py"]
