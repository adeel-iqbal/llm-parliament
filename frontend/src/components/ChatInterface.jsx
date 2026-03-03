import { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Stage1 from './Stage1';
import Stage2 from './Stage2';
import Stage3 from './Stage3';
import './ChatInterface.css';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const VALID_TYPES = [
  'image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp',
  'application/pdf',
  'text/plain', 'text/csv', 'text/markdown',
  'application/csv',
];

function StagePipeline({ loading, stage1, stage2, stage3 }) {
  const getState = (stageKey, data) => {
    if (data) return 'complete';
    if (loading?.[stageKey]) return 'active';
    return 'pending';
  };

  const steps = [
    { key: 'stage1', label: 'First Opinions', icon: '💬', state: getState('stage1', stage1) },
    { key: 'stage2', label: 'Peer Review', icon: '🔍', state: getState('stage2', stage2) },
    { key: 'stage3', label: 'Chairman', icon: '⚖️', state: getState('stage3', stage3) },
  ];

  return (
    <div className="stage-pipeline">
      {steps.map((step, i) => (
        <div key={step.key} className="pipeline-segment">
          <div className={`pipeline-step ${step.state}`}>
            <div className="pipeline-dot">
              {step.state === 'complete' ? '✓' : step.icon}
            </div>
            <span className="pipeline-label">{step.label}</span>
          </div>
          {i < steps.length - 1 && (
            <div className={`pipeline-connector ${step.state === 'complete' ? 'complete' : ''}`} />
          )}
        </div>
      ))}
    </div>
  );
}

function SkeletonLoader() {
  return (
    <div className="skeleton-block">
      <div className="skeleton-line long"></div>
      <div className="skeleton-line medium"></div>
      <div className="skeleton-line short"></div>
      <div className="skeleton-line long"></div>
      <div className="skeleton-line medium"></div>
    </div>
  );
}

export default function ChatInterface({
  conversation,
  onSendMessage,
  isLoading,
  onToggleSidebar,
}) {
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState([]);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [conversation]);

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
      if (file.size > MAX_FILE_SIZE) {
        alert(`File "${file.name}" is too large. Maximum size is 10MB.`);
        return;
      }
      const isValid = VALID_TYPES.includes(file.type) ||
        file.name.endsWith('.csv') || file.name.endsWith('.txt') || file.name.endsWith('.md');
      if (!isValid) {
        alert(`Unsupported file type: ${file.name}`);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result.split(',')[1];
        setAttachments(prev => [...prev, {
          filename: file.name,
          mime_type: file.type || 'text/plain',
          data: base64,
          preview: file.type.startsWith('image/') ? reader.result : null,
        }]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const removeAttachment = (index) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if ((input.trim() || attachments.length > 0) && !isLoading) {
      onSendMessage(input, attachments);
      setInput('');
      setAttachments([]);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  if (!conversation) {
    return (
      <div className="chat-interface">
        <div className="chat-header">
          <button className="hamburger-btn" onClick={onToggleSidebar}>&#9776;</button>
          <span className="chat-header-title">LLM Parliament</span>
        </div>
        <div className="welcome-screen">
          <div className="welcome-icon">🏛️</div>
          <h2>Welcome to LLM Parliament</h2>
          <p>Ask a question and a parliament of leading AI models will debate, vote, and deliver the best answer.</p>
          <div className="welcome-features">
            <div className="feature-card">
              <span className="feature-icon">💬</span>
              <span className="feature-label">Open Debate</span>
              <span className="feature-desc">4 top AI models respond independently</span>
            </div>
            <div className="feature-card">
              <span className="feature-icon">🗳️</span>
              <span className="feature-label">Anonymous Voting</span>
              <span className="feature-desc">Models rank each other's responses fairly</span>
            </div>
            <div className="feature-card">
              <span className="feature-icon">🏛️</span>
              <span className="feature-label">Speaker's Verdict</span>
              <span className="feature-desc">Chairman synthesizes the parliament's wisdom</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-interface">
      <div className="chat-header">
        <button className="hamburger-btn" onClick={onToggleSidebar}>&#9776;</button>
        <span className="chat-header-title">{conversation.title || 'New Conversation'}</span>
      </div>

      <div className="messages-container">
        {conversation.messages.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">💭</div>
            <h2>Ask your parliament anything</h2>
            <p>Your question will be debated by multiple AI models</p>
          </div>
        ) : (
          conversation.messages.map((msg, index) => (
            <div key={index} className="message-group fade-in">
              {msg.role === 'user' ? (
                <div className="user-message-wrapper">
                  <div className="user-message">
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="message-attachments">
                        {msg.attachments.map((att, i) => (
                          <div key={i} className="message-attachment">
                            {att.mime_type?.startsWith('image/') ? (
                              <img
                                src={att.preview || `data:${att.mime_type};base64,${att.data}`}
                                alt={att.filename}
                                className="attachment-image"
                              />
                            ) : (
                              <span className="file-badge">📄 {att.filename}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="markdown-content">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="assistant-message">
                  {/* Stage Pipeline */}
                  {(msg.loading?.stage1 || msg.loading?.stage2 || msg.loading?.stage3) && (
                    <StagePipeline
                      loading={msg.loading}
                      stage1={msg.stage1}
                      stage2={msg.stage2}
                      stage3={msg.stage3}
                    />
                  )}

                  {/* Stage 1 */}
                  {msg.loading?.stage1 && !msg.stage1 && <SkeletonLoader />}
                  {msg.stage1 && <Stage1 responses={msg.stage1} />}

                  {/* Stage 2 */}
                  {msg.loading?.stage2 && !msg.stage2 && <SkeletonLoader />}
                  {msg.stage2 && (
                    <Stage2
                      rankings={msg.stage2}
                      labelToModel={msg.metadata?.label_to_model}
                      aggregateRankings={msg.metadata?.aggregate_rankings}
                    />
                  )}

                  {/* Stage 3 */}
                  {msg.loading?.stage3 && !msg.stage3 && <SkeletonLoader />}
                  {msg.stage3 && <Stage3 finalResponse={msg.stage3} />}
                </div>
              )}
            </div>
          ))
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="input-area">
        <form className="input-form" onSubmit={handleSubmit}>
          {attachments.length > 0 && (
            <div className="attachments-preview">
              {attachments.map((att, i) => (
                <div key={i} className="attachment-chip">
                  {att.preview ? (
                    <img src={att.preview} alt={att.filename} className="attachment-thumb" />
                  ) : (
                    <span className="attachment-icon-small">📄</span>
                  )}
                  <span className="attachment-name">{att.filename}</span>
                  <button
                    type="button"
                    className="attachment-remove"
                    onClick={() => removeAttachment(i)}
                  >
                    &times;
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="input-row">
            <button
              type="button"
              className="attach-button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              title="Attach file"
            >
              📎
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/jpg,image/gif,image/webp,.pdf,.txt,.csv,.md"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />
            <textarea
              className="message-input"
              placeholder="Ask the parliament..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              rows={1}
            />
            <button
              type="submit"
              className="send-button"
              disabled={(!input.trim() && attachments.length === 0) || isLoading}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
