import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import axios from 'axios';
import { toast } from 'sonner';
import { Heart, MessageCircle, Bookmark, Trash2 } from 'lucide-react';
import CreatePost from './CreatePost';
import StoryViewer from './StoryViewer';
import StoryUploader from './StoryUploader';
import ReelGrid from './ReelGrid';
import ReelUploader from './ReelUploader';
import parseCaptionToElements from '../lib/parseCaptionToElements.jsx';

const API_URL = 'http://localhost:8000/api/v1/post';

export default function Home() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [newComment, setNewComment] = useState({});

  useEffect(() => {
    fetchPosts(1);
    // infinite scroll
    const onScroll = () => {
      if (!hasMore || loadingMore) return;
      const nearBottom = window.innerHeight + window.scrollY >= document.body.offsetHeight - 300;
      if (nearBottom) {
        fetchPosts(page + 1);
      }
    };
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const fetchPosts = async (targetPage = 1) => {
    try {
      if (targetPage === 1) setLoading(true);
      else setLoadingMore(true);

      const res = await axios.get(`${API_URL}/all?page=${targetPage}&limit=10`, {
        withCredentials: true,
      });
      if (res.data.success) {
        if (targetPage === 1) {
          setPosts(res.data.posts);
        } else {
          setPosts((prev) => [...prev, ...res.data.posts]);
        }
        setPage(targetPage);
        const total = res.data.pagination?.total || 0;
        const limit = res.data.pagination?.limit || 10;
        const fetched = targetPage * limit;
        setHasMore(fetched < total);
      }
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const likeHandler = async (postId) => {
    try {
      const res = await axios.get(`${API_URL}/${postId}/like`, {
        withCredentials: true,
      });
      if (res.data.success) {
        // Update local post state
        setPosts((prevPosts) =>
          prevPosts.map((post) => {
            if (post._id === postId) {
              const isLiked = post.likes.includes(user._id);
              return {
                ...post,
                likes: isLiked
                  ? post.likes.filter((id) => id !== user._id)
                  : [...post.likes, user._id],
              };
            }
            return post;
          })
        );
        toast.success(res.data.message);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const dislikeHandler = async (postId) => {
    try {
      const res = await axios.get(`${API_URL}/${postId}/dislike`, {
        withCredentials: true,
      });
      if (res.data.success) {
        setPosts((prevPosts) =>
          prevPosts.map((post) => {
            if (post._id === postId) {
              return {
                ...post,
                likes: post.likes.filter((id) => id !== user._id),
              };
            }
            return post;
          })
        );
        toast.success(res.data.message);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const bookmarkHandler = async (postId) => {
    try {
      const res = await axios.get(`${API_URL}/${postId}/bookmark`, {
        withCredentials: true,
      });
      if (res.data.success) {
        toast.success(res.data.message);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const deletePostHandler = async (postId) => {
    try {
      const res = await axios.delete(`${API_URL}/delete/${postId}`, {
        withCredentials: true,
      });
      if (res.data.success) {
        setPosts(posts.filter((post) => post._id !== postId));
        toast.success(res.data.message);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const commentHandler = async (postId) => {
    try {
      const commentText = newComment[postId];
      if (!commentText) {
        toast.error('Comment cannot be empty');
        return;
      }

      const res = await axios.post(
        `${API_URL}/${postId}/comment`,
        { text: commentText },
        { withCredentials: true }
      );

      if (res.data.success) {
        setPosts((prevPosts) =>
          prevPosts.map((post) => {
            if (post._id === postId) {
              return {
                ...post,
                comments: [...post.comments, res.data.comment],
              };
            }
            return post;
          })
        );
        setNewComment({ ...newComment, [postId]: '' });
        toast.success(res.data.message);
      }
    } catch (error) {
      console.log(error);
    }
  };

  if (loading) {
    return <div className="text-center py-10 text-white">Loading posts...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Create Post Form */}
  <StoryViewer />
  <StoryUploader />
  <CreatePost />
  <ReelUploader />
  <ReelGrid />

      <div className="space-y-6">
        {posts.length === 0 ? (
          <div className="text-center py-10 text-gray-400">No posts yet</div>
        ) : (
          posts.map((post) => (
            <div key={post._id} className="bg-gray-900 rounded-lg border border-gray-700 overflow-hidden">
              {/* Post Header */}
              <div className="p-4 border-b border-gray-700 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <img
                    src={post.author.profilePicture || 'https://via.placeholder.com/40'}
                    alt={post.author.username}
                    className="w-10 h-10 rounded-full"
                  />
                  <div>
                    <h3 className="font-semibold text-white">{post.author.username}</h3>
                    <p className="text-sm text-gray-400">
                      {new Date(post.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                {post.author._id === user._id && (
                  <button
                    onClick={() => deletePostHandler(post._id)}
                    className="text-red-500 hover:text-red-400"
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </div>

              {/* Post Image */}
              {post.image && (
                <img
                  src={post.image}
                  alt="Post"
                  className="w-full max-h-96 object-cover"
                />
              )}

              {/* Post Caption */}
              {post.caption && (
                <div className="p-4 border-b border-gray-700">
                  <p className="text-white">{parseCaptionToElements(post.caption)}</p>
                </div>
              )}

              {/* Post Stats */}
              <div className="px-4 py-2 border-b border-gray-700 flex justify-between text-sm text-gray-400">
                <span>{post.likes.length} likes</span>
                <span>{post.comments.length} comments</span>
              </div>

              {/* Post Actions */}
              <div className="p-4 border-b border-gray-700 flex justify-between">
                <button
                  onClick={() =>
                    post.likes.includes(user._id)
                      ? dislikeHandler(post._id)
                      : likeHandler(post._id)
                  }
                  className="flex items-center gap-2 text-gray-400 hover:text-red-500 transition"
                >
                  <Heart
                    size={20}
                    fill={post.likes.includes(user._id) ? 'currentColor' : 'none'}
                  />
                  Like
                </button>
                <button className="flex items-center gap-2 text-gray-400 hover:text-blue-500 transition">
                  <MessageCircle size={20} />
                  Comment
                </button>
                <button
                  onClick={() => bookmarkHandler(post._id)}
                  className="flex items-center gap-2 text-gray-400 hover:text-yellow-500 transition"
                >
                  <Bookmark size={20} />
                  Save
                </button>
              </div>

              {/* Comments Section */}
              <div className="px-4 py-3 space-y-3">
                {post.comments && post.comments.length > 0 && (
                  <div className="space-y-2">
                    {post.comments.slice(0, 3).map((comment) => (
                      <div key={comment._id} className="flex gap-2">
                        <img
                          src={comment.author.profilePicture || 'https://via.placeholder.com/32'}
                          alt={comment.author.username}
                          className="w-8 h-8 rounded-full"
                        />
                        <div className="flex-1">
                          <span className="font-semibold text-white text-sm">
                            {comment.author.username}
                          </span>
                          <p className="text-sm text-gray-300">{comment.text}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Comment Input */}
                <div className="flex gap-2 pt-2 border-t border-gray-700">
                  <input
                    type="text"
                    placeholder="Add a comment..."
                    value={newComment[post._id] || ''}
                    onChange={(e) =>
                      setNewComment({ ...newComment, [post._id]: e.target.value })
                    }
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        commentHandler(post._id);
                      }
                    }}
                    className="flex-1 bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none"
                  />
                  <button
                    onClick={() => commentHandler(post._id)}
                    className="bg-blue-600 hover:bg-blue-700 text-white rounded px-4 py-2 text-sm font-semibold"
                  >
                    Post
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
        {loadingMore && (
          <div className="text-center py-6 text-gray-400">Loading more posts...</div>
        )}
        {!hasMore && posts.length > 0 && (
          <div className="text-center py-6 text-gray-400">No more posts</div>
        )}
      </div>
    </div>
  );
}
