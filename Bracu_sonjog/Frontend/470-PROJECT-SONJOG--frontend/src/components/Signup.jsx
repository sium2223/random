import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setAuthUser } from '../redux/authSlice';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = 'http://localhost:8000/api/v1/user';

export default function Signup() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(false);
  const [input, setInput] = useState({
    username: '',
    email: '',
    password: '',
  });

  const changeEventHandler = (e) => {
    setInput({ ...input, [e.target.name]: e.target.value });
  };

  const signupHandler = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);

      // Check if all fields are filled
      if (!input.username || !input.email || !input.password) {
        toast.error('Please fill all fields');
        return;
      }

      // Register user. Include credentials so cookies (if set at register) are accepted in cross-port dev.
      const registerRes = await axios.post(
        `${API_URL}/register`,
        input,
        {
          headers: {
            'Content-Type': 'application/json',
          },
          withCredentials: true,
        }
      );

      if (registerRes.data.success) {
        toast.success(registerRes.data.message);
        
        // Auto-login after signup
        const loginRes = await axios.post(
          `${API_URL}/login`,
          { email: input.email, password: input.password },
          {
            headers: {
              'Content-Type': 'application/json',
            },
            withCredentials: true,
          }
        );

        if (loginRes.data.success) {
          dispatch(setAuthUser(loginRes.data.user));
          navigate('/');
          toast.success(loginRes.data.message);
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Signup failed');
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-black text-white">
      {/* Left side - Image/Branding */}
      <div className="flex-1 hidden lg:flex items-center justify-center bg-gradient-to-br from-purple-900 to-black">
        <div className="text-center">
          <h2 className="text-4xl font-bold mb-4">Join Sonjog</h2>
          <p className="text-gray-400">Connect with friends and share your moments</p>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-md px-8">
          <h1 className="text-3xl font-bold mb-8 text-center">Sonjog</h1>
          
          <form onSubmit={signupHandler} className="space-y-4">
            <input
              type="text"
              name="username"
              placeholder="Username"
              value={input.username}
              onChange={changeEventHandler}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded text-white placeholder-gray-500 focus:outline-none focus:border-white"
              disabled={loading}
            />

            <input
              type="email"
              name="email"
              placeholder="Email"
              value={input.email}
              onChange={changeEventHandler}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded text-white placeholder-gray-500 focus:outline-none focus:border-white"
              disabled={loading}
            />
            
            <input
              type="password"
              name="password"
              placeholder="Password"
              value={input.password}
              onChange={changeEventHandler}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded text-white placeholder-gray-500 focus:outline-none focus:border-white"
              disabled={loading}
            />

            <button
              type="submit"
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 rounded font-semibold disabled:opacity-50"
              disabled={loading}
            >
              {loading ? 'Creating Account...' : 'Sign Up'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm">
            Already have an account?{' '}
            <Link to="/login" className="text-blue-400 hover:text-blue-300">
              Log in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
