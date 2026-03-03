import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import './Stage3.css';

export default function Stage3({ finalResponse }) {
  if (!finalResponse) {
    return null;
  }

  const shortName = finalResponse.model.split('/')[1] || finalResponse.model;

  return (
    <div className="stage stage3 fade-in">
      <h3 className="stage-title">
        <span className="stage-icon">✅</span>
        Chairman's Response
      </h3>
      <div className="final-response">
        <div className="chairman-label">
          <span className="chairman-badge">Chairman</span>
          {shortName}
        </div>
        <div className="final-text markdown-content">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{finalResponse.response}</ReactMarkdown>
        </div>
      </div>
    </div>
  );
}
