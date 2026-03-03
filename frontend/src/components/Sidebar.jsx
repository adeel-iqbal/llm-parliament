import './Sidebar.css';

function groupConversations(conversations) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today - 86400000);
  const weekAgo = new Date(today - 7 * 86400000);

  const groups = [];
  const buckets = { today: [], yesterday: [], week: [], older: [] };

  conversations.forEach(conv => {
    const date = new Date(conv.created_at);
    if (date >= today) buckets.today.push(conv);
    else if (date >= yesterday) buckets.yesterday.push(conv);
    else if (date >= weekAgo) buckets.week.push(conv);
    else buckets.older.push(conv);
  });

  if (buckets.today.length > 0) groups.push({ label: 'Today', items: buckets.today });
  if (buckets.yesterday.length > 0) groups.push({ label: 'Yesterday', items: buckets.yesterday });
  if (buckets.week.length > 0) groups.push({ label: 'Previous 7 Days', items: buckets.week });
  if (buckets.older.length > 0) groups.push({ label: 'Older', items: buckets.older });

  return groups;
}

export default function Sidebar({
  conversations,
  currentConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  isOpen,
  onClose,
}) {
  const groups = groupConversations(conversations);

  return (
    <>
      {isOpen && <div className="sidebar-overlay" onClick={onClose} />}
      <div className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <span className="brand-icon">🏛️</span>
            <h1>LLM Parliament</h1>
          </div>
          <button className="new-conversation-btn" onClick={onNewConversation}>
            <span>+</span> New Chat
          </button>
        </div>

        <div className="conversation-list">
          {conversations.length === 0 ? (
            <div className="no-conversations">No conversations yet</div>
          ) : (
            groups.map((group) => (
              <div key={group.label} className="conversation-group">
                <div className="group-label">{group.label}</div>
                {group.items.map((conv) => (
                  <div
                    key={conv.id}
                    className={`conversation-item ${
                      conv.id === currentConversationId ? 'active' : ''
                    }`}
                    onClick={() => {
                      onSelectConversation(conv.id);
                      if (onClose) onClose();
                    }}
                  >
                    <div className="conversation-item-content">
                      <div className="conversation-title">
                        {conv.title || 'New Conversation'}
                      </div>
                    </div>
                    <button
                      className="delete-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm('Delete this conversation?')) {
                          onDeleteConversation(conv.id);
                        }
                      }}
                      title="Delete conversation"
                    >
                      &#x2715;
                    </button>
                  </div>
                ))}
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
