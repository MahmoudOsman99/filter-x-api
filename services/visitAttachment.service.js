'use strict';

const crypto = require('crypto');
const { VisitAttachment } = require('../models');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'visit-attachments';

function buildObjectPath({ visitId, assignmentId, originalName = 'attachment.jpg' }) {
  const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const scope = visitId ? `visits/${visitId}` : `assignments/${assignmentId || 'general'}`;
  const unique = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  return `${scope}/${unique}-${safeName}`;
}

async function uploadBufferToSupabase({ buffer, mimeType, objectPath }) {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  }

  const uploadUrl = `${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}/${objectPath}`;
  const res = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
      apikey: SUPABASE_SERVICE_KEY,
      'Content-Type': mimeType || 'application/octet-stream',
      'x-upsert': 'false',
    },
    body: buffer,
  });

  if (!res.ok) {
    const details = await res.text();
    throw new Error(`Supabase upload failed (${res.status}): ${details}`);
  }

  const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_BUCKET}/${objectPath}`;
  return { bucket: SUPABASE_BUCKET, path: objectPath, publicUrl };
}

async function createVisitAttachment({
  file,
  visitId = null,
  assignmentId = null,
  uploadedBy,
  attachmentType = 'photo',
  notes = null,
}) {
  const objectPath = buildObjectPath({
    visitId,
    assignmentId,
    originalName: file.originalname,
  });

  const uploaded = await uploadBufferToSupabase({
    buffer: file.buffer,
    mimeType: file.mimetype,
    objectPath,
  });

  return VisitAttachment.create({
    visit_id: visitId,
    assignment_id: assignmentId,
    uploaded_by: uploadedBy,
    attachment_type: attachmentType,
    storage_provider: 'supabase',
    bucket_name: uploaded.bucket,
    file_path: uploaded.path,
    file_url: uploaded.publicUrl,
    mime_type: file.mimetype,
    file_size: file.size,
    notes,
  });
}

module.exports = {
  createVisitAttachment,
  uploadBufferToSupabase,
};