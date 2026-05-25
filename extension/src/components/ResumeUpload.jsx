import { useRef, useState } from 'react';

export default function ResumeUpload({ file, onFile }) {
  const inputRef = useRef();
  const [dragging, setDragging] = useState(false);

  const handleFile = (f) => {
    if (!f) return;
    if (!f.name.match(/\.(pdf|docx)$/i)) {
      alert('Please upload a PDF or DOCX file.');
      return;
    }
    onFile(f);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  if (file) {
    return (
      <div className="file-selected fade-in">
        <span className="file-icon">📄</span>
        <span className="file-name">{file.name}</span>
        <button className="file-remove" onClick={() => onFile(null)} title="Remove">✕</button>
      </div>
    );
  }

  return (
    <div
      className={`upload-zone ${dragging ? 'drag-over' : ''}`}
      onClick={() => inputRef.current.click()}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <div className="upload-icon">📂</div>
      <p><strong>Click to upload</strong> or drag & drop</p>
      <p style={{ fontSize: 10, marginTop: 3 }}>PDF or DOCX · Max 5MB</p>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx"
        onChange={(e) => handleFile(e.target.files[0])}
      />
    </div>
  );
}
