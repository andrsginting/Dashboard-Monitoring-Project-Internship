#!/bin/bash

# Variables
IMAGE_NAME="dashboard-monitor"
REMOTE_USER="dcadmin"
REMOTE_HOST="10.0.5.77"
REMOTE_PATH="/home/dcadmin/dashboard-images"
TAR_FILE="$IMAGE_NAME.tar"

echo "🔹 Building Docker image..."
docker build -t $IMAGE_NAME .

echo "🔹 Saving image as $TAR_FILE..."
docker save -o ../$TAR_FILE $IMAGE_NAME

echo "🔹 Copying files to $REMOTE_HOST..."
scp $TAR_FILE $REMOTE_USER@$REMOTE_HOST:$REMOTE_PATH

echo "🔹 Deploying on remote server..."
ssh $REMOTE_USER@$REMOTE_HOST << EOF
    # Load Docker image
    docker load -i $REMOTE_PATH/$TAR_FILE
    
    # Stop and remove old container if exists
    docker stop $IMAGE_NAME || true
    docker rm $IMAGE_NAME || true
    
    # Run new container
    docker run -d \
      -p $TEST_PORT:8080 \
      -p 3001:3001 \
      --name $IMAGE_NAME \
      --restart unless-stopped \
      $IMAGE_NAME

    echo "Container logs:"
    docker logs $IMAGE_NAME
EOF

echo "✅ Deployment completed!"
echo "Access the application at http://$REMOTE_HOST:$TEST_PORT"
