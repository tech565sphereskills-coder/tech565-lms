FROM python:3.12-slim

RUN apt-get update && apt-get install -y --no-install-recommends nodejs && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --shell /usr/sbin/nologin sandboxuser

WORKDIR /sandbox
COPY app.py /sandbox/app.py

USER sandboxuser
EXPOSE 9000

CMD ["python3", "/sandbox/app.py"]
