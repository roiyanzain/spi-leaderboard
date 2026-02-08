'use client';

import { useState, useEffect } from 'react';
import { ref, set, push, onValue, off, remove, update } from 'firebase/database';
import { db } from '../../lib/firebase';
// ==================== NEW: FIREBASE AUTH IMPORTS ====================
import { 
  getAuth, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut,
  onAuthStateChanged 
} from 'firebase/auth';
import { getFirebaseApp } from '../../lib/firebase';
import Papa from "papaparse";
// =====================================================================

export default function AdminPage() {
  // ==================== NEW: AUTHENTICATION STATE ====================
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [showLoginForm, setShowLoginForm] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  // =====================================================================

  const [currentSection, setCurrentSection] = useState('games'); 
  const [showAddGameModal, setShowAddGameModal] = useState(false);
  const [showAddPlayerModal, setShowAddPlayerModal] = useState(false);
  const [showPlayerDetailModal, setShowPlayerDetailModal] = useState(false);
  const [showEditGameModal, setShowEditGameModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importUrl, setImportUrl] = useState('');
  const [importLoading, setImportLoading] = useState(false);
  const [importedPlayers, setImportedPlayers] = useState([]);
  const [selectedPlayersToImport, setSelectedPlayersToImport] = useState({});
  const [editingGame, setEditingGame] = useState(null);
  const [gameName, setGameName] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [playerUsername, setPlayerUsername] = useState('');
  const [score, setScore] = useState(0);
  const [selectedPlayer, setSelectedPlayer] = useState(''); 
  const [selectedGame, setSelectedGame] = useState('');
  const [selectedGameDetails, setSelectedGameDetails] = useState(null);
  const [selectedPlayerDetail, setSelectedPlayerDetail] = useState(null);
  const [editingScore, setEditingScore] = useState(null);
  const [editingScoreValue, setEditingScoreValue] = useState('');
  const [error, setError] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [games, setGames] = useState([]); 
  const [players, setPlayers] = useState([]);
  const [scores, setScores] = useState({});

  // ==================== NEW: INITIALIZE FIREBASE AUTH ====================
  useEffect(() => {
    setAuthLoading(true);
    try {
      const auth = getAuth();
      
      // Listen for authentication state changes
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        if (user) {
          setIsAuthenticated(true);
          setAuthUser({
            uid: user.uid,
            email: user.email,
            displayName: user.displayName || 'Admin'
          });
          setAuthError(null);
        } else {
          setIsAuthenticated(false);
          setAuthUser(null);
        }
        setAuthLoading(false);
      });

      return () => unsubscribe();
    } catch (err) {
      console.error('Auth initialization error:', err);
      setAuthLoading(false);
    }
  }, []);
  // =====================================================================

  // ==================== NEW: LOGIN FUNCTION ====================
  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    if (!email || !password) {
      setAuthError('Email dan password harus diisi!');
      setAuthLoading(false);
      return;
    }

    try {
      const auth = getAuth();
      await signInWithEmailAndPassword(auth, email, password);
      setEmail('');
      setPassword('');
    } catch (err) {
      if (err.code === 'auth/user-not-found') {
        setAuthError('Email tidak terdaftar!');
      } else if (err.code === 'auth/wrong-password') {
        setAuthError('Password salah!');
      } else if (err.code === 'auth/invalid-email') {
        setAuthError('Format email tidak valid!');
      } else {
        setAuthError('Gagal login: ' + err.message);
      }
    }
    setAuthLoading(false);
  };
  // ===========================================================

  // ==================== NEW: REGISTER FUNCTION ====================
  const handleRegister = async (e) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    if (!email || !password || !confirmPassword) {
      setAuthError('Semua field harus diisi!');
      setAuthLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setAuthError('Password tidak cocok!');
      setAuthLoading(false);
      return;
    }

    if (password.length < 6) {
      setAuthError('Password minimal 6 karakter!');
      setAuthLoading(false);
      return;
    }

    try {
      const auth = getAuth();
      await createUserWithEmailAndPassword(auth, email, password);
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setShowLoginForm(true);
      setAuthError(null);
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        setAuthError('Email sudah terdaftar!');
      } else if (err.code === 'auth/invalid-email') {
        setAuthError('Format email tidak valid!');
      } else if (err.code === 'auth/weak-password') {
        setAuthError('Password terlalu lemah!');
      } else {
        setAuthError('Gagal registrasi: ' + err.message);
      }
    }
    setAuthLoading(false);
  };
  // ==============================================================

  // ==================== NEW: LOGOUT FUNCTION ====================
  const handleLogout = async () => {
    setAuthLoading(true);
    try {
      const auth = getAuth();
      await signOut(auth);
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setShowLoginForm(true);
    } catch (err) {
      setAuthError('Gagal logout: ' + err.message);
    }
    setAuthLoading(false);
  };
  // ==============================================================

  // Fetch live data untuk games
  useEffect(() => {
    if (!isAuthenticated) return;

    const gamesRef = ref(db, 'games');
    const unsubscribe = onValue(gamesRef, (snap) => {
      const data = snap.val();
      const list = data ? Object.entries(data).map(([id, { name }]) => ({ id, name })) : [];
      setGames(list);
      if (list.length > 0 && !selectedGame) setSelectedGame(list[0].id);
    });
    
    return () => off(gamesRef, 'value', unsubscribe);
  }, [isAuthenticated, selectedGame]);

  // Fetch players
  useEffect(() => {
    if (!isAuthenticated) return;

    const playersRef = ref(db, 'players');
    const unsubscribe = onValue(playersRef, (snap) => {
      const data = snap.val();
      const list = data ? Object.entries(data).map(([id, val]) => ({ id, ...val })) : [];
      setPlayers(list);
    });
    
    return () => off(playersRef, 'value', unsubscribe);
  }, [isAuthenticated]);

  // Fetch all scores
  useEffect(() => {
    if (!isAuthenticated) return;

    const scoresRef = ref(db, 'scores');
    const unsubscribe = onValue(scoresRef, (snap) => {
      const data = snap.val();
      setScores(data || {});
    });
    
    return () => off(scoresRef, 'value', unsubscribe);
  }, [isAuthenticated]);

  // Game & Player Management Functions
  const handleAddGame = async () => {
    if (!gameName) {
      setError('Isi nama game!');
      return;
    }
    try {
      const gameRef = push(ref(db, 'games'));
      await set(gameRef, { name: gameName });
      setShowAddGameModal(false);
      setGameName('');
      setError(null);
      alert('Game ditambahkan!');
    } catch (err) {
      setError('Error: ' + err.message);
    }
  };

  const handleUpdateGame = async () => {
    if (!gameName || !editingGame) {
      setError('Isi nama game!');
      return;
    }
    try {
      await update(ref(db, `games/${editingGame.id}`), { name: gameName });
      setShowEditGameModal(false);
      setGameName('');
      setEditingGame(null);
      setError(null);
      alert('Game updated!');
    } catch (err) {
      setError('Error: ' + err.message);
    }
  };

  const handleDeleteGame = async (gameId) => {
    if (!confirm('Yakin ingin menghapus game ini? Semua skor akan dihapus juga!')) return;
    
    try {
      await remove(ref(db, `games/${gameId}`));
      
      if (scores[gameId]) {
        Object.keys(scores[gameId]).forEach(async (playerId) => {
          await remove(ref(db, `scores/${gameId}/${playerId}`));
        });
      }
      
      alert('Game deleted!');
      if (selectedGameDetails === gameId) {
        setSelectedGameDetails(null);
      }
    } catch (err) {
      setError('Error: ' + err.message);
    }
  };

  const handleAddPlayer = async () => {
    if (!playerName || !playerUsername) {
      setError('Isi nama dan username!');
      return;
    }
    try {
      const playerRef = push(ref(db, 'players'));
      await set(playerRef, { name: playerName, username: playerUsername });
      setShowAddPlayerModal(false);
      setPlayerName('');
      setPlayerUsername('');
      setError(null);
      alert('Player ditambahkan!');
    } catch (err) {
      setError('Error: ' + err.message);
    }
  };

  const handleUpdateScore = async () => {
    if (!selectedGame || !selectedPlayer || score < 0) {
      setError('Pilih game, player, dan isi skor valid!');
      return;
    }
    try {
      const scoreRef = ref(db, `scores/${selectedGame}/${selectedPlayer}`);
      await set(scoreRef, { score, timestamp: Date.now() });
      setError(null);
      alert('Skor updated!');
      setSelectedPlayer('');
      setScore(0);
    } catch (err) {
      setError('Error: ' + err.message);
    }
  };

  const handleDeletePlayer = async (playerId) => {
    if (!confirm('Yakin ingin menghapus player ini?')) return;
    
    try {
      await remove(ref(db, `players/${playerId}`));
      
      Object.keys(scores).forEach(async (gameId) => {
        if (scores[gameId][playerId]) {
          await remove(ref(db, `scores/${gameId}/${playerId}`));
        }
      });
      
      alert('Player deleted!');
      setShowPlayerDetailModal(false);
    } catch (err) {
      setError('Error: ' + err.message);
    }
  };

  const handleEditPlayerName = async () => {
    if (!playerName || !playerUsername) {
      setError('Isi nama dan username!');
      return;
    }
    try {
      await update(ref(db, `players/${selectedPlayerDetail.id}`), {
        name: playerName,
        username: playerUsername
      });
      alert('Player updated!');
      setPlayerName('');
      setPlayerUsername('');
      setShowPlayerDetailModal(false);
    } catch (err) {
      setError('Error: ' + err.message);
    }
  };

  const handleDeleteScore = async (gameId) => {
    if (!confirm('Yakin ingin menghapus skor ini?')) return;
    
    try {
      await remove(ref(db, `scores/${gameId}/${selectedPlayerDetail.id}`));
      alert('Score deleted!');
    } catch (err) {
      setError('Error: ' + err.message);
    }
  };

  const handleEditScore = async (gameId, newScore) => {
    if (newScore < 0) {
      setError('Skor harus positif!');
      return;
    }
    try {
      await set(ref(db, `scores/${gameId}/${selectedPlayerDetail.id}`), {
        score: parseInt(newScore),
        timestamp: Date.now()
      });
      setEditingScore(null);
      setEditingScoreValue('');
      alert('Score updated!');
    } catch (err) {
      setError('Error: ' + err.message);
    }
  };

  const extractSheetId = (url) => {
    const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    return match ? match[1] : null;
  };

  const handleImportFromGoogleSheets = async () => {
    if (!importUrl.trim()) {
      setError('Masukkan URL Google Sheets!');
      return;
    }

    setImportLoading(true);
    setError(null);

    try {
      const sheetId = extractSheetId(importUrl);
      if (!sheetId) {
        setError('URL Google Sheets tidak valid!');
        setImportLoading(false);
        return;
      }

      const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;
      
      const response = await fetch(csvUrl);
      if (!response.ok) throw new Error('Gagal mengambil data dari Google Sheets');

      const csvText = await response.text();

      const parsed = Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
      });

      if (!parsed.data || parsed.data.length === 0) {
        setError('Sheet kosong atau format tidak valid!');
        setImportLoading(false);
        return;
      }

      const normalize = (text) =>
        text
          .toLowerCase()
          .replace(/[^a-z0-9 ]/g, '') // remove : ( ) etc
          .trim();

      const data = parsed.data;
      const headers = Object.keys(data[0]).map(h => normalize(h));

      const nameIndex = headers.findIndex(
        h => h.includes('nama')
      );

      const usernameIndex = headers.findIndex(
        h =>
          h.includes('username') &&
          (h.includes('roblox') || h.includes('rbx') || h.includes('user'))
      );

      if (nameIndex === -1 || usernameIndex === -1) {
        setError('Kolom Nama Lengkap dan Username Roblox tidak ditemukan');
        return;
      }

      const keys = Object.keys(data[0]);
      const newPlayers = [];

      data.forEach(row => {
        const name = values[nameIndex];
        const username = values[usernameIndex];

        if (!name || !username) return;

        const exists = players.some(
          p => p.username.toLowerCase() === username.toLowerCase()
        );

        if (!exists) {
          newPlayers.push({
            id: crypto.randomUUID(),
            name: name.trim(),
            username: username.trim(),
            isNew: true,
          });
        }
      });
      
      if (newPlayers.length === 0) {
        setError('Tidak ada pemain baru yang ditemukan!');
        setImportLoading(false);
        return;
      }

      setImportedPlayers(newPlayers);
      const selection = {};
      newPlayers.forEach(p => {
        selection[p.id] = true;
      });
      setSelectedPlayersToImport(selection);
      
    } catch (err) {
      setError('Error: ' + err.message);
    } finally {
      setImportLoading(false);
    }
  };

  const handleConfirmImport = async () => {
    const playersToAdd = importedPlayers.filter(p => selectedPlayersToImport[p.id]);
    
    if (playersToAdd.length === 0) {
      setError('Pilih minimal satu pemain untuk diimport!');
      return;
    }

    try {
      let importedCount = 0;
      for (const player of playersToAdd) {
        const playerRef = push(ref(db, 'players'));
        await set(playerRef, { name: player.name, username: player.username });
        importedCount++;
      }

      alert(`${importedCount} pemain berhasil diimport!`);
      setShowImportModal(false);
      setImportUrl('');
      setImportedPlayers([]);
      setSelectedPlayersToImport({});
      setError(null);
    } catch (err) {
      setError('Error: ' + err.message);
    }
  };

  const togglePlayerSelection = (playerId) => {
    setSelectedPlayersToImport(prev => ({
      ...prev,
      [playerId]: !prev[playerId]
    }));
  };

  const toggleAllPlayers = () => {
    const allSelected = importedPlayers.every(p => selectedPlayersToImport[p.id]);
    const selection = {};
    importedPlayers.forEach(p => {
      selection[p.id] = !allSelected;
    });
    setSelectedPlayersToImport(selection);
  };

  const getGameLeaderboard = (gameId) => {
    if (!scores[gameId]) return [];
    
    return Object.entries(scores[gameId])
      .map(([playerId, data]) => {
        const player = players.find(p => p.id === playerId);
        return {
          playerId,
          playerName: player?.name || 'Unknown',
          username: player?.username || 'unknown',
          score: data.score,
          timestamp: data.timestamp
        };
      })
      .sort((a, b) => b.score - a.score);
  };

  const getPlayerScores = (playerId) => {
    const playerScores = [];
    Object.entries(scores).forEach(([gameId, gamePlayers]) => {
      if (gamePlayers[playerId]) {
        const game = games.find(g => g.id === gameId);
        playerScores.push({
          gameId,
          gameName: game?.name || 'Unknown',
          score: gamePlayers[playerId].score,
          timestamp: gamePlayers[playerId].timestamp
        });
      }
    });
    return playerScores.sort((a, b) => b.score - a.score);
  };

  const getOverallLeaderboard = () => {
    const playerScores = {};
    
    Object.entries(scores).forEach(([gameId, gamePlayers]) => {
      Object.entries(gamePlayers).forEach(([playerId, data]) => {
        if (!playerScores[playerId]) {
          const player = players.find(p => p.id === playerId);
          playerScores[playerId] = {
            playerId,
            playerName: player?.name || 'Unknown',
            username: player?.username || 'unknown',
            totalScore: 0,
            gamesPlayed: 0,
            scores: []
          };
        }
        playerScores[playerId].totalScore += data.score;
        playerScores[playerId].gamesPlayed += 1;
        playerScores[playerId].scores.push({
          gameId,
          gameName: games.find(g => g.id === gameId)?.name || 'Unknown',
          score: data.score
        });
      });
    });
    
    return Object.values(playerScores).sort((a, b) => b.totalScore - a.totalScore);
  };

  const openPlayerDetail = (player) => {
    setSelectedPlayerDetail(player);
    setPlayerName(player.name);
    setPlayerUsername(player.username);
    setShowPlayerDetailModal(true);
  };

  const openEditGameModal = (game) => {
    setEditingGame(game);
    setGameName(game.name);
    setShowEditGameModal(true);
  };

  // ==================== NEW: LOGIN PAGE COMPONENT ====================
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-flex gap-2 mb-4">
            <div className="w-4 h-4 bg-white rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
            <div className="w-4 h-4 bg-white rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            <div className="w-4 h-4 bg-white rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
          </div>
          <p className="text-white text-lg font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-6">
              <h1 className="text-2xl font-bold text-white text-center mb-2">Funverse Dashboard</h1>
            </div>

            {/* Form Content */}
            <div className="p-8 space-y-6">
              {/* Tabs */}
              <div className="flex gap-2 mb-6">
                <button
                  onClick={() => setShowLoginForm(true)}
                  className={`flex-1 py-2 rounded-lg font-semibold transition ${
                    showLoginForm
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Login
                </button>
                <button
                  onClick={() => setShowLoginForm(false)}
                  className={`flex-1 py-2 rounded-lg font-semibold transition ${
                    !showLoginForm
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Register
                </button>
              </div>

              {/* Login Form */}
              {showLoginForm ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@example.com"
                      className="
                        w-full px-4 py-3 rounded-xl border border-gray-300
                        text-gray-900 placeholder-gray-400
                        focus:ring-2 focus:ring-blue-500 focus:border-transparent
                        dark:text-gray-900 dark:placeholder-gray-400 dark:bg-white
                      "
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="
                        w-full px-4 py-3 rounded-xl border border-gray-300
                        text-gray-900 placeholder-gray-400
                        focus:ring-2 focus:ring-blue-500 focus:border-transparent
                        dark:text-gray-900 dark:placeholder-gray-400 dark:bg-white
                      "
                    />
                  </div>

                  {authError && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl">
                      <p className="text-red-600 text-sm">{authError}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition"
                  >
                    {authLoading ? 'Loading...' : 'Login'}
                  </button>
                </form>
              ) : (
                /* Register Form */
                <form onSubmit={handleRegister} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@example.com"
                      className="
                        w-full px-4 py-3 rounded-xl border border-gray-300
                        text-gray-900 placeholder-gray-400
                        focus:ring-2 focus:ring-blue-500 focus:border-transparent
                        dark:text-gray-900 dark:placeholder-gray-400 dark:bg-white
                      "
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="
                        w-full px-4 py-3 rounded-xl border border-gray-300
                        text-gray-900 placeholder-gray-400
                        focus:ring-2 focus:ring-blue-500 focus:border-transparent
                        dark:text-gray-900 dark:placeholder-gray-400 dark:bg-white
                      "
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Confirm Password</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="
                        w-full px-4 py-3 rounded-xl border border-gray-300
                        text-gray-900 placeholder-gray-400
                        focus:ring-2 focus:ring-blue-500 focus:border-transparent
                        dark:text-gray-900 dark:placeholder-gray-400 dark:bg-white
                      "
                    />
                  </div>

                  {authError && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl">
                      <p className="text-red-600 text-sm">{authError}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition"
                  >
                    {authLoading ? 'Loading...' : 'Register'}
                  </button>
                </form>
              )}
            </div>

            {/* Footer */}
            <div className="bg-gray-50 px-8 py-4 text-center text-xs text-gray-600">
              <p>🔒 Secure authentication with Firebase</p>
            </div>
          </div>
        </div>
      </div>
    );
  }
  // =====================================================================

  // Main Admin Dashboard (shown after authentication)
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-slate-100 dark:from-gray-950 dark:via-slate-900 dark:to-gray-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-800/50 shadow-sm">
        <div className="flex items-center justify-between px-4 py-4 md:px-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="md:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              aria-label="Toggle sidebar"
            >
              <svg className="w-6 h-6 text-gray-700 dark:text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {sidebarOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>

            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg">
                <img
                  src="https://logosandtypes.com/wp-content/uploads/2021/01/roblox.svg"
                  alt="Roblox Logo"
                  className="h-8 w-8 filter invert brightness-0"
                />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">Funverse Dashboard</h1>
              </div>
            </div>
          </div>

          {/* ==================== NEW: USER INFO & LOGOUT BUTTON ====================*/}
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-gray-900 dark:text-white">{authUser?.email}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Logged in</p>
            </div>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition"
            >
              Logout
            </button>
          </div>
          {/* ========================================================================*/}
        </div>
      </header>

      <div className="flex h-[calc(100vh-80px)]">
        {/* Sidebar */}
        <aside className={`${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } md:translate-x-0 w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 overflow-y-auto transition-transform duration-300 fixed md:static z-20 h-full`}>
          <nav className="p-6 space-y-2">
            {['games', 'players', 'scores', 'leaderboard'].map((item) => (
              <button
                key={item}
                onClick={() => {
                  setCurrentSection(item);
                  setSidebarOpen(false);
                }}
                className={`w-full text-left px-4 py-3 rounded-xl font-semibold transition ${
                  currentSection === item
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          <div className="p-6 md:p-8">
            <section className="space-y-6">
              {/* Games Section */}
              {currentSection === 'games' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Games</h2>
                    <button
                      onClick={() => {
                        setShowAddGameModal(true);
                        setError(null);
                      }}
                      className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-500/30 transition"
                    >
                      + Add Game
                    </button>
                  </div>

                  {games.length === 0 ? (
                    <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-300 dark:border-gray-600">
                      <p className="text-gray-500 dark:text-gray-400">No games yet. Create one to get started!</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {games.map((game) => (
                        <div key={game.id} className="group bg-white dark:bg-gray-800 rounded-2xl shadow-lg hover:shadow-xl transition p-6 border border-gray-200 dark:border-gray-700">
                          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{game.name}</h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                            {getGameLeaderboard(game.id).length} players
                          </p>
                          <div className="flex gap-2">
                            <button
                              onClick={() => openEditGameModal(game)}
                              className="flex-1 py-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg font-semibold hover:bg-blue-200 dark:hover:bg-blue-900/50 transition"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteGame(game.id)}
                              className="flex-1 py-2 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg font-semibold hover:bg-red-200 dark:hover:bg-red-900/50 transition"
                            >
                              Delete
                            </button>
                            <button
                              onClick={() => {
                                setSelectedGame(game.id);
                                setCurrentSection('leaderboard');
                              }}
                              className="flex-1 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition"
                            >
                              View
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Players Section */}
              {currentSection === 'players' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Players</h2>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setShowImportModal(true);
                          setError(null);
                          setImportUrl('');
                          setImportedPlayers([]);
                        }}
                        className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl font-semibold hover:from-green-700 hover:to-emerald-700 shadow-lg shadow-green-500/30 transition flex items-center gap-2"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                        </svg>
                        Import from Sheets
                      </button>
                      <button
                        onClick={() => {
                          setShowAddPlayerModal(true);
                          setError(null);
                        }}
                        className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-500/30 transition"
                      >
                        + Add Player
                      </button>
                    </div>
                  </div>

                  {players.length === 0 ? (
                    <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-300 dark:border-gray-600">
                      <p className="text-gray-500 dark:text-gray-400">No players yet. Add your first player!</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {players.map((player) => (
                        <div
                          key={player.id}
                          onClick={() => openPlayerDetail(player)}
                          className="group bg-white dark:bg-gray-800 rounded-2xl shadow-lg hover:shadow-xl hover:scale-105 transition cursor-pointer p-6 border border-gray-200 dark:border-gray-700"
                        >
                          <div className="flex items-center gap-3 mb-3">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-lg">
                              {player.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-lg text-gray-900 dark:text-white truncate">{player.name}</p>
                              <p className="text-sm text-gray-600 dark:text-gray-400">@{player.username}</p>
                            </div>
                          </div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 text-center mt-3 cursor-pointer hover:text-blue-600">
                            Click to view details →
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Scores Section */}
              {currentSection === 'scores' && (
                <div className="space-y-6">
                  <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Add/Update Scores</h2>

                  <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8 space-y-6 border border-gray-200 dark:border-gray-700">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                        Select Game
                      </label>
                      <select
                        value={selectedGame}
                        onChange={(e) => setSelectedGame(e.target.value)}
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-gray-900 dark:text-white"
                      >
                        {games.map((game) => (
                          <option key={game.id} value={game.id}>
                            {game.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                        Select Player
                      </label>
                      <select
                        value={selectedPlayer}
                        onChange={(e) => setSelectedPlayer(e.target.value)}
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-gray-900 dark:text-white"
                      >
                        <option value="">-- Select Player --</option>
                        {players.map((player) => (
                          <option key={player.id} value={player.id}>
                            {player.name} (@{player.username})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                        Score
                      </label>
                      <input
                        type="number"
                        value={score}
                        onChange={(e) => setScore(parseInt(e.target.value) || 0)}
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-gray-900 dark:text-white"
                        min="0"
                      />
                    </div>

                    {error && (
                      <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
                        <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
                      </div>
                    )}

                    <button
                      onClick={handleUpdateScore}
                      className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-500/30 transition"
                    >
                      Update Score
                    </button>
                  </div>
                </div>
              )}

              {/* Leaderboard Section */}
              {currentSection === 'leaderboard' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Leaderboard</h2>
                  </div>

                  {selectedGameDetails === null && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {games.map((game) => (
                        <button
                          key={game.id}
                          onClick={() => setSelectedGameDetails(game.id)}
                          className="group bg-white dark:bg-gray-800 rounded-2xl shadow-lg hover:shadow-xl transition p-6 border border-gray-200 dark:border-gray-700 text-left"
                        >
                          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{game.name}</h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {getGameLeaderboard(game.id).length} players
                          </p>
                        </button>
                      ))}
                    </div>
                  )}

                  {selectedGameDetails !== null && (
                    <div>
                      <button
                        onClick={() => setSelectedGameDetails(null)}
                        className="mb-4 px-4 py-2 text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                      >
                        ← Back to Games
                      </button>

                      <div className="space-y-4">
                        {getGameLeaderboard(selectedGameDetails).map((entry, index) => (
                          <div
                            key={entry.playerId}
                            className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 hover:shadow-xl transition animate-fadeIn"
                          >
                            <div className="flex items-center gap-4">
                              <div className={`flex-shrink-0 w-14 h-14 rounded-full flex items-center justify-center font-bold text-xl ${
                                index === 0 ? 'bg-gradient-to-br from-yellow-400 to-amber-500 text-white shadow-lg' :
                                index === 1 ? 'bg-gradient-to-br from-gray-300 to-slate-400 text-white shadow-lg' :
                                index === 2 ? 'bg-gradient-to-br from-orange-400 to-amber-500 text-white shadow-lg' :
                                'bg-gradient-to-br from-purple-600 to-pink-600 text-white'
                              }`}>
                                {index + 1}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-bold text-xl text-gray-900 dark:text-white truncate">{entry.playerName}</p>
                                <p className="text-sm text-gray-600 dark:text-gray-400">@{entry.username}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-3xl font-bold text-purple-600 dark:text-purple-400">{entry.score}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        </main>
      </div>

      {/* Add Game Modal */}
      {showAddGameModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-slideUp">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4">
              <h2 className="text-xl font-bold text-white">Add New Game</h2>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Game Name
                </label>
                <input
                  type="text"
                  value={gameName}
                  onChange={(e) => setGameName(e.target.value)}
                  placeholder="Enter game name"
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-gray-900 dark:text-white"
                  autoFocus
                />
              </div>

              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
                  <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    setShowAddGameModal(false);
                    setError(null);
                  }}
                  className="flex-1 px-4 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddGame}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-500/30 transition"
                >
                  Save Game
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Game Modal */}
      {showEditGameModal && editingGame && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-slideUp">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4">
              <h2 className="text-xl font-bold text-white">Edit Game</h2>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Game Name
                </label>
                <input
                  type="text"
                  value={gameName}
                  onChange={(e) => setGameName(e.target.value)}
                  placeholder="Enter game name"
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-gray-900 dark:text-white"
                  autoFocus
                />
              </div>

              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
                  <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    setShowEditGameModal(false);
                    setError(null);
                    setEditingGame(null);
                  }}
                  className="flex-1 px-4 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateGame}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-500/30 transition"
                >
                  Save Game
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Player Modal */}
      {showAddPlayerModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-slideUp">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4">
              <h2 className="text-xl font-bold text-white">Add New Player</h2>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Player Name
                </label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Enter player name"
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-gray-900 dark:text-white"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Username
                </label>
                <input
                  type="text"
                  value={playerUsername}
                  onChange={(e) => setPlayerUsername(e.target.value)}
                  placeholder="Enter username"
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-gray-900 dark:text-white"
                />
              </div>

              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
                  <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    setShowAddPlayerModal(false);
                    setError(null);
                  }}
                  className="flex-1 px-4 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddPlayer}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-500/30 transition"
                >
                  Save Player
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-slideUp my-8">
            <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-6 py-4">
              <h2 className="text-xl font-bold text-white">Import Pemain dari Google Sheets</h2>
            </div>

            <div className="p-6 space-y-4 max-h-[calc(100vh-300px)] overflow-y-auto">
              {importedPlayers.length === 0 ? (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                      URL Google Sheets
                    </label>
                    <input
                      type="text"
                      value={importUrl}
                      onChange={(e) => setImportUrl(e.target.value)}
                      placeholder="Paste link Google Sheets di sini..."
                      className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition text-gray-900 dark:text-white"
                    />
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                      📌 Pastikan sheet publik dan memiliki kolom "Name" dan "Username"
                    </p>
                  </div>

                  {error && (
                    <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
                      <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
                    </div>
                  )}

                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={() => {
                        setShowImportModal(false);
                        setImportUrl('');
                        setError(null);
                      }}
                      className="flex-1 px-4 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 transition"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleImportFromGoogleSheets}
                      disabled={importLoading}
                      className="flex-1 px-4 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl font-semibold hover:from-green-700 hover:to-emerald-700 shadow-lg shadow-green-500/30 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {importLoading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Loading...
                        </>
                      ) : (
                        'Fetch Data'
                      )}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                        Pemain Baru Ditemukan ({Object.values(selectedPlayersToImport).filter(Boolean).length}/{importedPlayers.length})
                      </h3>
                      <button
                        onClick={toggleAllPlayers}
                        className="text-sm px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-900/50 transition"
                      >
                        {importedPlayers.every(p => selectedPlayersToImport[p.id]) ? 'Unselect All' : 'Select All'}
                      </button>
                    </div>

                    <div className="space-y-2">
                      {importedPlayers.map((player) => (
                        <div
                          key={player.id}
                          onClick={() => togglePlayerSelection(player.id)}
                          className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition border border-gray-200 dark:border-gray-600"
                        >
                          <input
                            type="checkbox"
                            checked={selectedPlayersToImport[player.id] || false}
                            onChange={() => {}}
                            className="w-5 h-5 rounded border-gray-300 text-green-600 focus:ring-2 focus:ring-green-500 cursor-pointer"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-gray-900 dark:text-white truncate">{player.name}</p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">@{player.username}</p>
                          </div>
                          <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-3 py-1 rounded-full font-semibold">
                            New
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {error && (
                    <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
                      <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
                    </div>
                  )}

                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={() => {
                        setImportedPlayers([]);
                        setSelectedPlayersToImport({});
                        setImportUrl('');
                      }}
                      className="flex-1 px-4 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 transition"
                    >
                      Back
                    </button>
                    <button
                      onClick={() => {
                        setShowImportModal(false);
                        setImportUrl('');
                        setImportedPlayers([]);
                        setSelectedPlayersToImport({});
                      }}
                      className="flex-1 px-4 py-3 bg-gray-300 dark:bg-gray-600 text-gray-900 dark:text-white rounded-xl font-semibold hover:bg-gray-400 dark:hover:bg-gray-500 transition"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleConfirmImport}
                      disabled={!Object.values(selectedPlayersToImport).some(Boolean)}
                      className="flex-1 px-4 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl font-semibold hover:from-green-700 hover:to-emerald-700 shadow-lg shadow-green-500/30 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Import {Object.values(selectedPlayersToImport).filter(Boolean).length} Pemain
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Player Detail Modal */}
      {showPlayerDetailModal && selectedPlayerDetail && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-slideUp my-8">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-white">{selectedPlayerDetail.name}</h2>
                <p className="text-blue-100">@{selectedPlayerDetail.username}</p>
              </div>
              <button
                onClick={() => setShowPlayerDetailModal(false)}
                className="text-white hover:bg-blue-700 p-2 rounded-lg transition"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6 max-h-[calc(100vh-300px)] overflow-y-auto">
              <div className="mb-8 pb-8 border-b border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Edit Player Info</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      Player Name
                    </label>
                    <input
                      type="text"
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-gray-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      Username
                    </label>
                    <input
                      type="text"
                      value={playerUsername}
                      onChange={(e) => setPlayerUsername(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-gray-900 dark:text-white"
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={handleEditPlayerName}
                      className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition"
                    >
                      Save Changes
                    </button>
                  </div>
                </div>
              </div>

              <div className="mb-8 pb-8 border-b border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Score Per Game</h3>
                
                {getPlayerScores(selectedPlayerDetail.id).length === 0 ? (
                  <div className="text-center py-8 bg-gray-50 dark:bg-gray-700 rounded-xl">
                    <p className="text-gray-500 dark:text-gray-400">No scores yet</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {getPlayerScores(selectedPlayerDetail.id).map((score) => (
                      <div
                        key={score.gameId}
                        className="flex items-center justify-between bg-gray-50 dark:bg-gray-700 p-4 rounded-xl border border-gray-200 dark:border-gray-600"
                      >
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white">{score.gameName}</p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {new Date(score.timestamp).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <p className="text-3xl font-bold text-purple-600 dark:text-purple-400">{score.score}</p>
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                setEditingScore(score.gameId);
                                setEditingScoreValue(score.score.toString());
                              }}
                              className="p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-900/50 transition"
                              title="Edit score"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => handleDeleteScore(score.gameId)}
                              className="p-2 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/50 transition"
                              title="Delete score"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {editingScore && (
                <div className="mb-8 pb-8 border-b border-gray-200 dark:border-gray-700 bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                    Edit Score - {games.find(g => g.id === editingScore)?.name}
                  </h3>
                  <div className="flex gap-3">
                    <input
                      type="number"
                      value={editingScoreValue}
                      onChange={(e) => setEditingScoreValue(e.target.value)}
                      className="flex-1 px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 transition text-gray-900 dark:text-white"
                      min="0"
                    />
                    <button
                      onClick={() => handleEditScore(editingScore, editingScoreValue)}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => {
                        setEditingScore(null);
                        setEditingScoreValue('');
                      }}
                      className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-900 dark:text-white rounded-lg font-semibold hover:bg-gray-400 dark:hover:bg-gray-500 transition"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-4">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 text-red-600">Danger Zone</h3>
                <button
                  onClick={() => handleDeletePlayer(selectedPlayerDetail.id)}
                  className="w-full px-4 py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition"
                >
                  Delete Player
                </button>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  This will delete the player and all their scores across all games.
                </p>
              </div>

              {error && (
                <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
                  <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
                </div>
              )}
            </div>

            <div className="bg-gray-50 dark:bg-gray-700 px-6 py-4 border-t border-gray-200 dark:border-gray-600">
              <button
                onClick={() => setShowPlayerDetailModal(false)}
                className="w-full px-4 py-3 bg-gray-300 dark:bg-gray-600 text-gray-900 dark:text-white rounded-xl font-semibold hover:bg-gray-400 dark:hover:bg-gray-500 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }

        .animate-slideUp {
          animation: slideUp 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}