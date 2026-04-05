import { useState, useEffect, useRef } from "react";
import { useAuthStore } from "./store/useAuthStore";
import { useChatStore } from "./store/useChatStore";
import "./Chat.css";

/* ─── SVG Icons ─── */
const SendIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="22" y1="2" x2="11" y2="13" />
        <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
);

const LogoutIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <polyline points="16 17 21 12 16 7" />
        <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
);

const SearchIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
);

const ImageIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <polyline points="21 15 16 10 5 21" />
    </svg>
);

const ChatBubbleIcon = () => (
    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="currentColor" opacity="0.15">
        <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z" />
        <path d="M7 9h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2z" />
    </svg>
);

const CloseIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
);

const NewChatIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        <line x1="12" y1="8" x2="12" y2="14" />
        <line x1="9" y1="11" x2="15" y2="11" />
    </svg>
);

const EmailIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
        <polyline points="22,6 12,13 2,6" />
    </svg>
);

const TrashIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="3 6 5 6 21 6" />
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        <line x1="10" y1="11" x2="10" y2="17" />
        <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
);

/* ─── Helper ─── */
function formatTime(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function getInitials(name) {
    if (!name) return "?";
    return name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
}

/* ─── Chat Component ─── */
function Chat() {
    const { authUser, logout, onlineUsers } = useAuthStore();
    const {
        users,
        messages,
        selectedUser,
        isUsersLoading,
        isMessagesLoading,
        getUsers,
        getMessages,
        sendMessage,
        setSelectedUser,
        searchUsers,
        searchResults,
        isSearching,
        clearSearchResults,
        deleteMessage,
        deleteMessageForMe,
        deleteChatForMe,
        subscribeToMessages,
        unsubscribeFromMessages,
    } = useChatStore();

    const [messageText, setMessageText] = useState("");
    const [imagePreview, setImagePreview] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [showMobileSidebar, setShowMobileSidebar] = useState(true);
    const [showNewChatModal, setShowNewChatModal] = useState(false);
    const [newChatEmail, setNewChatEmail] = useState("");
    const [contextMenu, setContextMenu] = useState(null); // { msgId, x, y, isSent }
    const messagesEndRef = useRef(null);
    const fileInputRef = useRef(null);

    useEffect(() => {
        getUsers();
    }, [getUsers]);

    useEffect(() => {
        if (selectedUser) {
            getMessages(selectedUser._id);
            subscribeToMessages();

            return () => unsubscribeFromMessages();
        }
    }, [selectedUser, getMessages, subscribeToMessages, unsubscribeFromMessages]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Close context menu on click anywhere
    useEffect(() => {
        const handleClick = () => setContextMenu(null);
        if (contextMenu) {
            document.addEventListener("click", handleClick);
            return () => document.removeEventListener("click", handleClick);
        }
    }, [contextMenu]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!messageText.trim() && !imagePreview) return;

        await sendMessage({
            message: messageText.trim(),
            image: imagePreview,
        });

        setMessageText("");
        setImagePreview(null);
    };

    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (!file.type.startsWith("image/")) return;

        const reader = new FileReader();
        reader.onloadend = () => {
            setImagePreview(reader.result);
        };
        reader.readAsDataURL(file);
    };

    const removeImagePreview = () => {
        setImagePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const handleSelectUser = (user) => {
        setSelectedUser(user);
        setShowMobileSidebar(false);
    };

    const handleNewChatSearch = async (e) => {
        e.preventDefault();
        if (!newChatEmail.trim()) return;
        await searchUsers(newChatEmail.trim());
    };

    const handleSelectSearchUser = (user) => {
        setSelectedUser(user);
        setShowNewChatModal(false);
        setNewChatEmail("");
        clearSearchResults();
        setShowMobileSidebar(false);
        // Refresh sidebar to include the new user if a message is sent
        getUsers();
    };

    const handleCloseNewChat = () => {
        setShowNewChatModal(false);
        setNewChatEmail("");
        clearSearchResults();
    };

    const handleMessageContextMenu = (e, msgId, isSent) => {
        e.preventDefault();
        const menuWidth = 200;
        const menuHeight = isSent ? 140 : 80;
        const x = Math.min(e.clientX, window.innerWidth - menuWidth);
        const y = Math.min(e.clientY, window.innerHeight - menuHeight);
        setContextMenu({ msgId, x, y, isSent });
    };

    const handleDeleteMessage = async () => {
        if (!contextMenu) return;
        await deleteMessage(contextMenu.msgId);
        setContextMenu(null);
    };

    const handleDeleteForMe = async () => {
        if (!contextMenu) return;
        await deleteMessageForMe(contextMenu.msgId);
        setContextMenu(null);
    };

    const handleDeleteChat = async () => {
        if (!selectedUser) return;
        const confirmed = window.confirm(`Delete entire chat with ${selectedUser.fullname}? This only deletes it for you.`);
        if (!confirmed) return;
        await deleteChatForMe(selectedUser._id);
    };

    const filteredUsers = users.filter((u) =>
        u.fullname.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="chat-page">
            {/* ─── Sidebar ─── */}
            <aside className={`chat-sidebar ${showMobileSidebar ? "show" : ""}`}>
                {/* Sidebar Header */}
                <div className="sidebar-header">
                    <div className="sidebar-user-info">
                        <div className="sidebar-avatar">
                            {authUser?.profilepic ? (
                                <img src={authUser.profilepic} alt={authUser.fullname} />
                            ) : (
                                <span>{getInitials(authUser?.fullname)}</span>
                            )}
                            <div className="online-dot" />
                        </div>
                        <div className="sidebar-user-text">
                            <h3>{authUser?.fullname}</h3>
                            <p>Online</p>
                        </div>
                    </div>
                    <div className="sidebar-header-actions">
                        <button className="new-chat-btn" onClick={() => setShowNewChatModal(true)} title="New Chat">
                            <NewChatIcon />
                        </button>
                        <button className="logout-btn" onClick={logout} title="Logout">
                            <LogoutIcon />
                        </button>
                    </div>
                </div>

                {/* Search */}
                <div className="sidebar-search">
                    <SearchIcon />
                    <input
                        type="text"
                        placeholder="Search contacts…"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>

                {/* User List */}
                <div className="sidebar-users">
                    {isUsersLoading ? (
                        <div className="sidebar-loading">
                            {[...Array(5)].map((_, i) => (
                                <div key={i} className="skeleton-user">
                                    <div className="skeleton-avatar" />
                                    <div className="skeleton-text">
                                        <div className="skeleton-line long" />
                                        <div className="skeleton-line short" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : filteredUsers.length === 0 ? (
                        <div className="no-users">
                            <p>{searchQuery ? "No contacts found" : "No users yet"}</p>
                        </div>
                    ) : (
                        filteredUsers.map((user) => (
                            <button
                                key={user._id}
                                className={`user-item ${selectedUser?._id === user._id ? "active" : ""}`}
                                onClick={() => handleSelectUser(user)}
                            >
                                <div className="user-avatar">
                                    {user.profilepic ? (
                                        <img src={user.profilepic} alt={user.fullname} />
                                    ) : (
                                        <span>{getInitials(user.fullname)}</span>
                                    )}
                                    {onlineUsers.includes(user._id) && (
                                        <div className="online-dot" />
                                    )}
                                </div>
                                <div className="user-info">
                                    <h4>{user.fullname}</h4>
                                    <p>{user.email}</p>
                                </div>
                            </button>
                        ))
                    )}
                </div>
            </aside>

            {/* ─── New Chat Search Modal ─── */}
            {showNewChatModal && (
                <div className="new-chat-overlay" onClick={handleCloseNewChat}>
                    <div className="new-chat-modal" onClick={(e) => e.stopPropagation()}>
                        {/* Modal Header */}
                        <div className="new-chat-modal-header">
                            <h3>New Chat</h3>
                            <button className="modal-close-btn" onClick={handleCloseNewChat}>
                                <CloseIcon />
                            </button>
                        </div>

                        {/* Search Input */}
                        <form className="new-chat-search-form" onSubmit={handleNewChatSearch}>
                            <div className="new-chat-search-input">
                                <EmailIcon />
                                <input
                                    type="email"
                                    placeholder="Enter email address to find user…"
                                    value={newChatEmail}
                                    onChange={(e) => setNewChatEmail(e.target.value)}
                                    autoFocus
                                />
                            </div>
                            <button type="submit" className="new-chat-search-btn" disabled={!newChatEmail.trim() || isSearching}>
                                {isSearching ? (
                                    <div className="search-spinner" />
                                ) : (
                                    <SearchIcon />
                                )}
                            </button>
                        </form>

                        {/* Search Results */}
                        <div className="new-chat-results">
                            {isSearching ? (
                                <div className="new-chat-loading">
                                    {[...Array(3)].map((_, i) => (
                                        <div key={i} className="skeleton-user">
                                            <div className="skeleton-avatar" />
                                            <div className="skeleton-text">
                                                <div className="skeleton-line long" />
                                                <div className="skeleton-line short" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : searchResults.length > 0 ? (
                                searchResults.map((user) => (
                                    <button
                                        key={user._id}
                                        className="new-chat-user-item"
                                        onClick={() => handleSelectSearchUser(user)}
                                    >
                                        <div className="user-avatar">
                                            {user.profilepic ? (
                                                <img src={user.profilepic} alt={user.fullname} />
                                            ) : (
                                                <span>{getInitials(user.fullname)}</span>
                                            )}
                                        </div>
                                        <div className="user-info">
                                            <h4>{user.fullname}</h4>
                                            <p>{user.email}</p>
                                        </div>
                                    </button>
                                ))
                            ) : newChatEmail && !isSearching ? (
                                <div className="new-chat-empty">
                                    <div className="empty-icon">
                                        <SearchIcon />
                                    </div>
                                    <p>No user found with this email</p>
                                    <span>Try searching with a different email address</span>
                                </div>
                            ) : (
                                <div className="new-chat-hint">
                                    <div className="hint-icon">
                                        <EmailIcon />
                                    </div>
                                    <p>Search by email</p>
                                    <span>Enter an email address to find and start chatting with someone new</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ─── Chat Area ─── */}
            <main className="chat-main">
                {!selectedUser ? (
                    /* No Chat Selected */
                    <div className="no-chat-selected">
                        <div className="no-chat-icon">
                            <ChatBubbleIcon />
                        </div>
                        <h2>Welcome, {authUser?.fullname?.split(" ")[0]}!</h2>
                        <p>Select a conversation from the sidebar to start chatting</p>
                    </div>
                ) : (
                    <>
                        {/* Chat Header */}
                        <div className="chat-header">
                            <button
                                className="back-btn mobile-only"
                                onClick={() => setShowMobileSidebar(true)}
                            >
                                ←
                            </button>
                            <div className="chat-header-user">
                                <div className="chat-header-avatar">
                                    {selectedUser.profilepic ? (
                                        <img src={selectedUser.profilepic} alt={selectedUser.fullname} />
                                    ) : (
                                        <span>{getInitials(selectedUser.fullname)}</span>
                                    )}
                                </div>
                                <div>
                                    <h3>{selectedUser.fullname}</h3>
                                    <p>{onlineUsers.includes(selectedUser._id) ? "Online" : "Offline"}</p>
                                </div>
                            </div>
                            <button className="delete-chat-btn" onClick={handleDeleteChat} title="Delete chat">
                                <TrashIcon />
                            </button>
                        </div>

                        {/* Messages */}
                        <div className="chat-messages">
                            {isMessagesLoading ? (
                                <div className="messages-loading">
                                    {[...Array(4)].map((_, i) => (
                                        <div key={i} className={`skeleton-message ${i % 2 === 0 ? "left" : "right"}`}>
                                            <div className="skeleton-bubble" />
                                        </div>
                                    ))}
                                </div>
                            ) : messages.length === 0 ? (
                                <div className="no-messages">
                                    <p>No messages yet. Say hello! 👋</p>
                                </div>
                            ) : (
                                messages.map((msg) => {
                                    const isSent = msg.senderId === authUser._id;
                                    return (
                                        <div
                                            key={msg._id}
                                            className={`message ${isSent ? "sent" : "received"}`}
                                            onContextMenu={(e) => handleMessageContextMenu(e, msg._id, isSent)}
                                        >
                                            <div className="message-bubble">
                                                {msg.image && (
                                                    <img src={msg.image} alt="Attachment" className="message-image" />
                                                )}
                                                {msg.message && <p>{msg.message}</p>}
                                                <span className="message-time">{formatTime(msg.timestamp || msg.createdAt)}</span>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Context Menu */}
                        {contextMenu && (
                            <div
                                className="msg-context-menu"
                                style={{ top: contextMenu.y, left: contextMenu.x }}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <button className="context-menu-item delete-for-me" onClick={handleDeleteForMe}>
                                    <TrashIcon />
                                    <span>Delete for me</span>
                                </button>
                                {contextMenu.isSent && (
                                    <button className="context-menu-item delete" onClick={handleDeleteMessage}>
                                        <TrashIcon />
                                        <span>Delete for everyone</span>
                                    </button>
                                )}
                            </div>
                        )}

                        {/* Image Preview */}
                        {imagePreview && (
                            <div className="image-preview-bar">
                                <img src={imagePreview} alt="Preview" />
                                <button onClick={removeImagePreview} className="remove-preview">
                                    <CloseIcon />
                                </button>
                            </div>
                        )}

                        {/* Message Input */}
                        <form className="chat-input-area" onSubmit={handleSendMessage}>
                            <input
                                type="file"
                                accept="image/*"
                                ref={fileInputRef}
                                onChange={handleImageUpload}
                                hidden
                            />
                            <button
                                type="button"
                                className="attach-btn"
                                onClick={() => fileInputRef.current?.click()}
                                title="Send image"
                            >
                                <ImageIcon />
                            </button>
                            <input
                                type="text"
                                className="message-input"
                                placeholder="Type a message…"
                                value={messageText}
                                onChange={(e) => setMessageText(e.target.value)}
                            />
                            <button
                                type="submit"
                                className="send-btn"
                                disabled={!messageText.trim() && !imagePreview}
                            >
                                <SendIcon />
                            </button>
                        </form>
                    </>
                )}
            </main>
        </div>
    );
}

export default Chat;
