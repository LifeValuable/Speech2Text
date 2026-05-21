import { useState } from 'react';

const UploadForm = ({ onUpload }) => {
  const [file, setFile] = useState(null);
  const [agreed, setAgreed] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file || !agreed) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await onUpload(formData);
      console.log('Upload response:', response.data);
    } catch (err) {
      console.error('Upload error', err);
    }
    setUploading(false);
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="file"
        accept="audio/*"
        onChange={(e) => setFile(e.target.files[0])}
        required
      />
      <label>
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          required
        />
        I agree to the Terms of Service and Privacy Policy
      </label>
      <button type="submit" disabled={uploading || !file || !agreed}>
        {uploading ? 'Uploading...' : 'Transcribe'}
      </button>
    </form>
  );
};

export default UploadForm;