# Supabase PostgreSQL CA

`supabase-ca.crt` is the public Supabase Root 2021 CA certificate used to verify the session pooler's TLS certificate. It is not a credential.

- Source: `https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt`
- SHA-256 certificate fingerprint: `80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA`
- Valid through: 26 April 2031

The certificate and fingerprint were checked before connecting. If Supabase rotates its CA, download the new certificate from **Project Settings → Database → SSL Configuration**, verify it, and update this file and the bundled certificate together.
