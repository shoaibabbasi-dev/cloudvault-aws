# CloudVault — AWS Free Tier Deployment Guide

This guide connects **CloudVault** to real AWS services in two safe stages:
1. **Stage A:** Connect your local app to a real private **Amazon S3** bucket.
2. **Stage B:** Deploy the full stack to **AWS EC2 + RDS PostgreSQL + VPC + IAM Role + CloudWatch**.

> **Free Tier Cost Safety First:** Before creating any resources, open **AWS Billing & Cost Management → Budgets** and create a **Zero-Spend / \$1 budget alert** sent to your email. Never create a NAT Gateway, Multi-AZ RDS, or unattached Elastic IP.

---

## Step 1: Create a Private Amazon S3 Bucket
1. Open **S3 → Create bucket**.
2. Name: `cloudvault-storage-<yourname>-<unique>` (globally unique, lowercase).
3. Region: choose one closest to you (e.g., `us-east-1` or `ap-south-1`).
4. **Block ALL Public Access:** keep all 4 checkboxes **ENABLED**.
5. **Bucket Versioning:** Enable (recommended for recovery).
6. **Default Encryption:** SSE-S3 (`AES-256`) enabled.
7. Click **Create bucket**.
8. Open the bucket → **Permissions → Cross-origin resource sharing (CORS)** and paste [`aws/s3-cors.json`](./s3-cors.json) (update `AllowedOrigins` with your EC2/domain URL).
9. *(Optional)* Add a **Lifecycle rule** to expire noncurrent versions after 30 days so storage stays free.

---

## Step 2: Create Least-Privilege IAM Policy & EC2 Role
1. Open **IAM → Policies → Create policy → JSON**.
2. Paste [`aws/iam-policy.json`](./iam-policy.json) and replace `REPLACE_WITH_YOUR_BUCKET_NAME` with your bucket name.
3. Name it `CloudVaultAppPolicy` and save.
4. For **EC2 production**: open **IAM → Roles → Create role → AWS Service → EC2**, attach `CloudVaultAppPolicy`, and name it `CloudVaultEC2Role`.
5. For **Stage A (local S3 testing only)**: create a temporary IAM User with `CloudVaultAppPolicy`, generate an access key, put it in your private `backend/.env`, and **delete the key** after testing.

Test locally with S3:
```env
STORAGE_PROVIDER=s3
AWS_REGION=us-east-1
S3_BUCKET_NAME=cloudvault-storage-<yourname>-<unique>
AWS_ACCESS_KEY_ID=your_temp_key
AWS_SECRET_ACCESS_KEY=your_temp_secret
```
Restart the backend. The sidebar badge will automatically switch from **Local Dev Storage** (amber) to **AWS S3 Connected** (green).

---

## Step 3: Create VPC Security Groups & RDS PostgreSQL
1. In **EC2 → Security Groups**, create:
   - `cloudvault-ec2-sg`: allow inbound `HTTP 80` (0.0.0.0/0), `HTTPS 443` (0.0.0.0/0), and `SSH 22` (**My IP only**).
   - `cloudvault-rds-sg`: allow inbound `PostgreSQL 5432` **only from `cloudvault-ec2-sg`**.
2. Open **RDS → Create database**:
   - Engine: **PostgreSQL 16**
   - Template: **Free tier** (`db.t3.micro` or `db.t4g.micro`, **Single-AZ**)
   - DB identifier: `cloudvault-db`
   - Master username: `dbadmin`, strong password
   - Initial database name: `cloudvault`
   - Public access: **No**
   - VPC security group: `cloudvault-rds-sg`
3. Copy the RDS endpoint once status is **Available**.

---

## Step 4: Launch EC2 & Deploy CloudVault
1. Open **EC2 → Launch instance**:
   - AMI: **Ubuntu 24.04 LTS**
   - Instance type: **Free tier eligible** (`t2.micro` or `t3.micro`)
   - Key pair: create/download `.pem`
   - Security group: `cloudvault-ec2-sg`
   - Advanced details → **IAM instance profile:** `CloudVaultEC2Role`
2. SSH into EC2 and install dependencies:
   ```bash
   sudo apt update && sudo apt install -y nginx git
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt install -y nodejs
   sudo npm install -g pm2
   ```
3. Clone your repo to `/var/www/cloudvault` and configure `backend/.env`:
   ```env
   NODE_ENV=production
   PORT=4000
   APP_URL=http://YOUR_EC2_PUBLIC_IP
   BACKEND_PUBLIC_URL=http://YOUR_EC2_PUBLIC_IP
   CORS_ORIGIN=http://YOUR_EC2_PUBLIC_IP
   DATABASE_URL=postgresql://dbadmin:PASSWORD@RDS_ENDPOINT:5432/cloudvault?sslmode=require
   JWT_SECRET=<random-64-char-string>
   STORAGE_PROVIDER=s3
   AWS_REGION=us-east-1
   S3_BUCKET_NAME=cloudvault-storage-<yourname>-<unique>
   # Leave AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY EMPTY — EC2 IAM Role is used automatically!
   ```
4. Build, push schema to RDS, and start:
   ```bash
   cd /var/www/cloudvault/backend
   npm ci && npx prisma generate && npx prisma db push && npm run build
   sudo mkdir -p /var/log/cloudvault && sudo chown $USER:$USER /var/log/cloudvault
   pm2 start /var/www/cloudvault/aws/ecosystem.config.cjs && pm2 save && pm2 startup

   cd /var/www/cloudvault/frontend
   echo "VITE_API_URL=/api" > .env
   npm ci && npm run build
   ```
5. Copy `aws/nginx.conf` to `/etc/nginx/sites-available/cloudvault`, replace `YOUR_DOMAIN_OR_EC2_PUBLIC_IP`, enable it, and reload:
   ```bash
   sudo ln -s /etc/nginx/sites-available/cloudvault /etc/nginx/sites-enabled/
   sudo rm -f /etc/nginx/sites-enabled/default
   sudo nginx -t && sudo systemctl reload nginx
   ```

---

## Step 5: Enable CloudWatch Logs (Demo Observability)
Install the **Amazon CloudWatch Agent** on EC2 and configure it to ship `/var/log/cloudvault/out.log` and `/var/log/cloudvault/error.log` into log group `/cloudvault/backend` (retention: **7 days**).

---

## Step 6: Post-Demo Cleanup (Avoid Charges!)
After your instructor grades your presentation:
1. Terminate the EC2 instance.
2. Delete the RDS instance (disable final snapshot if you don't need a backup).
3. Empty and delete the S3 bucket (delete old versions too if versioning is enabled).
4. Delete any temporary IAM access keys.
