'use client';

import { useState, useEffect } from 'react';
import { ref, onValue } from 'firebase/database';
import { db } from '../../lib/firebase';

export default function UserLeaderboardPage() {
  const [playerData, setPlayerData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [prevScores, setPrevScores] = useState({});
  
  // ==================== NEW: VIEW STATE MANAGEMENT ====================
  const [viewMode, setViewMode] = useState('default'); // 'default' | 'list' | 'grid'
  // =====================================================================

  useEffect(() => {
    setLoading(true);
    
    // Fetch games
    const gamesRef = ref(db, 'games');
    const gamesUnsubscribe = onValue(gamesRef, (gamesSnap) => {
      const gamesData = gamesSnap.val();
      const gamesList = gamesData ? Object.entries(gamesData).map(([id, { name }]) => ({ id, name })) : [];
      
      // Fetch players
      const playersRef = ref(db, 'players');
      const playersUnsubscribe = onValue(playersRef, (playersSnap) => {
        const playersData = playersSnap.val();
        const playersList = playersData ? Object.entries(playersData).map(([id, val]) => ({ id, ...val })) : [];
        
        // Fetch scores
        const scoresRef = ref(db, 'scores');
        const scoresUnsubscribe = onValue(scoresRef, (scoresSnap) => {
          const scoresData = scoresSnap.val();
          
          // Process data
          const playerScores = {};
          
          if (scoresData) {
            Object.entries(scoresData).forEach(([gameId, gamePlayers]) => {
              Object.entries(gamePlayers).forEach(([playerId, scoreObj]) => {
                if (!playerScores[playerId]) {
                  const player = playersList.find(p => p.id === playerId);
                  playerScores[playerId] = {
                    id: playerId,
                    name: player?.name || 'Unknown',
                    username: player?.username || 'unknown',
                    totalScore: 0,
                    gamesPlayed: 0,
                    scores: []
                  };
                }
                
                const game = gamesList.find(g => g.id === gameId);
                playerScores[playerId].scores.push({
                  gameId,
                  gameName: game?.name || 'Unknown',
                  score: scoreObj.score,
                  timestamp: scoreObj.timestamp
                });
                playerScores[playerId].totalScore += scoreObj.score;
                playerScores[playerId].gamesPlayed += 1;
              });
            });
          }
          
          // Sort by total score
          const sorted = Object.values(playerScores).sort((a, b) => b.totalScore - a.totalScore);
          setPlayerData(sorted);
          setLoading(false);
        });
        
        return () => scoresUnsubscribe();
      });
      
      return () => playersUnsubscribe();
    });
    
    return () => gamesUnsubscribe();
  }, []);

  const getMedalEmoji = (index) => {
    if (index === 0) return '🥇';
    if (index === 1) return '🥈';
    if (index === 2) return '🥉';
    return '⭐';
  };

  const getMedalColor = (index) => {
    if (index === 0) return 'from-yellow-300 to-yellow-500';
    if (index === 1) return 'from-gray-200 to-gray-400';
    if (index === 2) return 'from-orange-300 to-orange-500';
    return 'from-purple-400 to-pink-500';
  };

  const getScoreBgColor = (index) => {
    if (index === 0) return 'from-yellow-50 to-amber-50 dark:from-yellow-950 dark:to-amber-900';
    if (index === 1) return 'from-gray-50 to-slate-50 dark:from-gray-900 dark:to-slate-900';
    if (index === 2) return 'from-orange-50 to-amber-50 dark:from-orange-950 dark:to-amber-900';
    return 'from-slate-50 to-gray-50 dark:from-slate-900 dark:to-gray-900';
  };

  // ==================== NEW: GET TOP 3 HIGHLIGHT STATUS ====================
  const isTop3 = (index) => index < 3;
  // =====================================================================

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 dark:from-black dark:via-purple-950 dark:to-black overflow-hidden">
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '0.5s' }}></div>
      </div>

      {/* Content */}
      <div className="relative z-10">
        {/* Header */}
        <header className="sticky top-0 z-20 backdrop-blur-xl bg-white/10 border-b border-white/20 shadow-lg">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="text-center mb-4">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-pink-300 to-blue-300 mb-2 tracking-tight">
                🏆 FUNVERSE LEADERBOARD 🏆
              </h1>
              <p className="text-gray-300 text-lg font-medium">Siapa sajakah yang menjadi pemain terbaik disini?</p>
            </div>

            {/* ==================== NEW: VIEW TOGGLE BUTTONS ====================*/}
            {!loading && playerData.length > 0 && (
              <div className="flex justify-center gap-3 flex-wrap">
                <button
                  onClick={() => setViewMode('default')}
                  className={`px-4 py-2 rounded-xl font-semibold transition-all duration-300 flex items-center gap-2 ${
                    viewMode === 'default'
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/50'
                      : 'bg-white/10 text-gray-300 hover:bg-white/20'
                  }`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  Default
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`px-4 py-2 rounded-xl font-semibold transition-all duration-300 flex items-center gap-2 ${
                    viewMode === 'list'
                      ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white shadow-lg shadow-green-500/50'
                      : 'bg-white/10 text-gray-300 hover:bg-white/20'
                  }`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                  List
                </button>
                <button
                  onClick={() => setViewMode('grid')}
                  className={`px-4 py-2 rounded-xl font-semibold transition-all duration-300 flex items-center gap-2 ${
                    viewMode === 'grid'
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/50'
                      : 'bg-white/10 text-gray-300 hover:bg-white/20'
                  }`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                  </svg>
                  Grid
                </button>
              </div>
            )}
            {/* ================================================================*/}
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {loading ? (
            <div className="flex items-center justify-center min-h-[400px]">
              <div className="text-center">
                <div className="inline-flex gap-2 mb-4">
                  <div className="w-3 h-3 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                  <div className="w-3 h-3 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-3 h-3 bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                </div>
                <p className="text-gray-300 text-lg font-medium">Memuat data pemain...</p>
              </div>
            </div>
          ) : playerData.length === 0 ? (
            <div className="text-center py-20">
              <div className="inline-block text-6xl mb-4">🎮</div>
              <h2 className="text-2xl font-bold text-white mb-2">Belum Ada Data</h2>
              <p className="text-gray-400">Mulai bermain dan raih posisi di papan peringkat!</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* ==================== DEFAULT VIEW ====================*/}
              {viewMode === 'default' && (
                <>
                  {/* Top 3 Special Display */}
                  {playerData.length >= 1 && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                      {/* 2nd Place */}
                      {playerData[1] && (
                        <div className="h-full" style={{
                          animation: 'slideUp 0.6s ease-out 0.2s both'
                        }}>
                          <div className={`bg-gradient-to-br ${getMedalColor(1)} rounded-2xl p-1 h-full transform hover:scale-105 transition-transform duration-300`}>
                            <div className="bg-gradient-to-br from-gray-900/95 to-gray-800/95 rounded-xl p-6 h-full flex flex-col items-center text-center">
                              <div className="text-6xl mb-3 animate-bounce" style={{ animationDelay: '0.2s' }}>
                                {getMedalEmoji(1)}
                              </div>
                              <p className="text-3xl font-black text-gray-300 mb-2">#2</p>
                              <h3 className="text-xl font-bold text-white mb-1 truncate w-full">
                                {playerData[1].name}
                              </h3>
                              <p className="text-gray-400 text-sm mb-4">@{playerData[1].username}</p>
                              <div className="bg-gray-700/50 rounded-lg px-4 py-2 mb-4 w-full">
                                <p className="text-4xl font-black text-gray-300">{playerData[1].totalScore}</p>
                                <p className="text-xs text-gray-400 mt-1">{playerData[1].gamesPlayed} permainan</p>
                              </div>
                              <button
                                onClick={() => setSelectedPlayer(playerData[1])}
                                className="w-full bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-500 hover:to-gray-600 text-white font-bold py-2 rounded-lg transition-all duration-300 text-sm"
                              >
                                Lihat Detail
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 1st Place */}
                      <div style={{
                        animation: 'slideUp 0.6s ease-out both'
                      }}>
                        <div className={`bg-gradient-to-br ${getMedalColor(0)} rounded-2xl p-1.5 transform hover:scale-105 transition-transform duration-300 md:scale-110 md:col-span-1`}>
                          <div className="bg-gradient-to-br from-gray-900/95 to-gray-800/95 rounded-xl p-6 flex flex-col items-center text-center">
                            <div className="text-7xl mb-3 animate-bounce">
                              {getMedalEmoji(0)}
                            </div>
                            <p className="text-4xl font-black text-yellow-300 mb-2">#1</p>
                            <h3 className="text-2xl font-bold text-white mb-2 truncate w-full">
                              {playerData[0].name}
                            </h3>
                            <p className="text-gray-400 text-sm mb-4">@{playerData[0].username}</p>
                            <div className="bg-yellow-500/20 border border-yellow-500/50 rounded-lg px-4 py-3 mb-4 w-full">
                              <p className="text-5xl font-black text-yellow-300">{playerData[0].totalScore}</p>
                              <p className="text-xs text-yellow-300/70 mt-1">{playerData[0].gamesPlayed} permainan</p>
                            </div>
                            <button
                              onClick={() => setSelectedPlayer(playerData[0])}
                              className="w-full bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-gray-900 font-bold py-2 rounded-lg transition-all duration-300 text-sm"
                            >
                              Lihat Detail
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* 3rd Place */}
                      {playerData[2] && (
                        <div className="h-full" style={{
                          animation: 'slideUp 0.6s ease-out 0.4s both'
                        }}>
                          <div className={`bg-gradient-to-br ${getMedalColor(2)} rounded-2xl p-1 h-full transform hover:scale-105 transition-transform duration-300`}>
                            <div className="bg-gradient-to-br from-gray-900/95 to-gray-800/95 rounded-xl p-6 h-full flex flex-col items-center text-center">
                              <div className="text-6xl mb-3 animate-bounce" style={{ animationDelay: '0.4s' }}>
                                {getMedalEmoji(2)}
                              </div>
                              <p className="text-3xl font-black text-orange-300 mb-2">#3</p>
                              <h3 className="text-xl font-bold text-white mb-1 truncate w-full">
                                {playerData[2].name}
                              </h3>
                              <p className="text-gray-400 text-sm mb-4">@{playerData[2].username}</p>
                              <div className="bg-orange-700/50 rounded-lg px-4 py-2 mb-4 w-full">
                                <p className="text-4xl font-black text-orange-300">{playerData[2].totalScore}</p>
                                <p className="text-xs text-orange-300/70 mt-1">{playerData[2].gamesPlayed} permainan</p>
                              </div>
                              <button
                                onClick={() => setSelectedPlayer(playerData[2])}
                                className="w-full bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-bold py-2 rounded-lg transition-all duration-300 text-sm"
                              >
                                Lihat Detail
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Rest of the leaderboard */}
                  {playerData.length > 3 && (
                    <div className="space-y-3">
                      <h2 className="text-2xl font-bold text-white ml-2 mb-4">Pemain Lainnya</h2>
                      {playerData.slice(3).map((player, idx) => {
                        const actualIndex = idx + 3;
                        return (
                          <div
                            key={player.id}
                            onClick={() => setSelectedPlayer(player)}
                            style={{
                              animation: `slideUp 0.6s ease-out ${0.5 + (idx * 0.05)}s both`
                            }}
                            className="group cursor-pointer"
                          >
                            <div className={`bg-gradient-to-r ${getScoreBgColor(actualIndex)} hover:shadow-2xl rounded-2xl p-4 sm:p-6 border border-white/10 hover:border-white/30 transition-all duration-300 transform hover:scale-102`}>
                              <div className="flex items-center justify-between gap-4">
                                <div className="flex items-center gap-4 flex-1 min-w-0">
                                  <div className="flex-shrink-0 w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                                    <span className="text-3xl font-black text-white group-hover:scale-110 transition-transform">
                                      {getMedalEmoji(actualIndex)}
                                    </span>
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                      <p className="text-2xl font-black text-white">#{actualIndex + 1}</p>
                                      <h3 className="text-lg sm:text-xl font-bold text-white truncate group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-yellow-300 group-hover:to-pink-300 transition-all">
                                        {player.name}
                                      </h3>
                                    </div>
                                    <p className="text-gray-400 text-sm truncate">@{player.username}</p>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                      {player.scores.slice(0, 3).map((score) => (
                                        <span key={score.gameId} className="text-xs bg-white/10 px-2 py-1 rounded-full text-gray-300">
                                          {score.gameName}: {score.score}
                                        </span>
                                      ))}
                                      {player.scores.length > 3 && (
                                        <span className="text-xs bg-white/10 px-2 py-1 rounded-full text-gray-300">
                                          +{player.scores.length - 3} more
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex-shrink-0 text-right">
                                  <p className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 to-pink-300">
                                    {player.totalScore}
                                  </p>
                                  <p className="text-xs sm:text-sm text-gray-400 mt-1">{player.gamesPlayed} games</p>
                                  <div className="mt-2 text-xl group-hover:scale-110 transition-transform">
                                    →
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
              {/* =====================================================*/}

              {/* ==================== LIST VIEW ====================*/}
              {viewMode === 'list' && (
                <div className="space-y-3">
                  {playerData.map((player, index) => (
                    <div
                      key={player.id}
                      onClick={() => setSelectedPlayer(player)}
                      style={{
                        animation: `slideUp 0.4s ease-out ${index * 0.03}s both`
                      }}
                      className={`group cursor-pointer rounded-2xl p-4 sm:p-6 border transition-all duration-300 transform hover:scale-102 hover:shadow-2xl ${
                        isTop3(index)
                          ? `bg-gradient-to-r ${getScoreBgColor(index)} border-white/20`
                          : 'bg-gradient-to-r from-slate-50 to-gray-50 dark:from-slate-900 dark:to-gray-900 border-white/10 hover:border-white/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4">
                        {/* Left: Rank & Name */}
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                          <div className={`flex-shrink-0 w-16 h-16 rounded-full flex items-center justify-center font-bold text-xl ${
                            isTop3(index)
                              ? index === 0 ? 'bg-gradient-to-br from-yellow-400 to-yellow-500 text-white shadow-lg'
                              : index === 1 ? 'bg-gradient-to-br from-gray-300 to-gray-400 text-white shadow-lg'
                              : 'bg-gradient-to-br from-orange-400 to-orange-500 text-white shadow-lg'
                              : 'bg-gradient-to-br from-purple-600 to-pink-600 text-white'
                          }`}>
                            {isTop3(index) ? getMedalEmoji(index) : `#${index + 1}`}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className={`text-lg sm:text-xl font-black truncate ${
                              isTop3(index)
                                ? index === 0 ? 'text-yellow-600 dark:text-yellow-300'
                                : index === 1 ? 'text-gray-600 dark:text-gray-300'
                                : 'text-orange-600 dark:text-orange-300'
                                : 'text-gray-900 dark:text-white'
                            }`}>
                              {player.name}
                            </p>
                            <p className={`text-sm truncate ${
                              isTop3(index)
                                ? 'text-gray-600 dark:text-gray-400'
                                : 'text-gray-600 dark:text-gray-400'
                            }`}>
                              @{player.username}
                            </p>
                          </div>
                        </div>

                        {/* Right: Score */}
                        <div className="flex-shrink-0 text-right">
                          <p className={`text-3xl sm:text-4xl font-black ${
                            isTop3(index)
                              ? index === 0 ? 'text-yellow-600 dark:text-yellow-300'
                              : index === 1 ? 'text-gray-600 dark:text-gray-300'
                              : 'text-orange-600 dark:text-orange-300'
                              : 'text-purple-600 dark:text-purple-400'
                          }`}>
                            {player.totalScore}
                          </p>
                          <p className={`text-xs sm:text-sm mt-1 ${
                            isTop3(index)
                              ? 'text-gray-600 dark:text-gray-400'
                              : 'text-gray-600 dark:text-gray-400'
                          }`}>
                            {player.gamesPlayed} games
                          </p>
                        </div>
                      </div>

                      {/* Game scores preview */}
                      <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap gap-2">
                        {player.scores.slice(0, 4).map((score) => (
                          <span key={score.gameId} className={`text-xs px-3 py-1 rounded-full font-medium ${
                            isTop3(index)
                              ? 'bg-white/20 text-gray-700 dark:text-gray-300'
                              : 'bg-white/10 text-gray-600 dark:text-gray-400'
                          }`}>
                            {score.gameName}: {score.score}
                          </span>
                        ))}
                        {player.scores.length > 4 && (
                          <span className={`text-xs px-3 py-1 rounded-full font-medium ${
                            isTop3(index)
                              ? 'bg-white/20 text-gray-700 dark:text-gray-300'
                              : 'bg-white/10 text-gray-600 dark:text-gray-400'
                          }`}>
                            +{player.scores.length - 4} more
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {/* ================================================*/}

              {/* ==================== GRID VIEW ====================*/}
              {viewMode === 'grid' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  {playerData.map((player, index) => (
                    <div
                      key={player.id}
                      onClick={() => setSelectedPlayer(player)}
                      style={{
                        animation: `slideUp 0.4s ease-out ${(index % 12) * 0.03}s both`
                      }}
                      className={`group cursor-pointer rounded-xl overflow-hidden transition-all duration-300 transform hover:scale-110 hover:shadow-2xl ${
                        isTop3(index)
                          ? `bg-gradient-to-br ${getMedalColor(index)} p-0.5`
                          : 'border border-white/10'
                      }`}
                    >
                      <div className={`rounded-lg p-4 text-center h-full flex flex-col items-center justify-center ${
                        isTop3(index)
                          ? 'bg-gradient-to-br from-gray-900/95 to-gray-800/95'
                          : 'bg-gradient-to-br from-slate-800/80 to-gray-800/80'
                      }`}>
                        {/* Medal/Rank */}
                        <div className={`text-4xl sm:text-5xl mb-2 ${isTop3(index) ? 'animate-bounce' : ''}`}>
                          {getMedalEmoji(index)}
                        </div>

                        {/* Rank Number */}
                        <p className={`text-xl sm:text-2xl font-black mb-2 ${
                          isTop3(index)
                            ? index === 0 ? 'text-yellow-300'
                            : index === 1 ? 'text-gray-300'
                            : 'text-orange-300'
                            : 'text-gray-300'
                        }`}>
                          #{index + 1}
                        </p>

                        {/* Player Name */}
                        <h3 className="text-base sm:text-lg font-bold text-white mb-1 line-clamp-2 w-full">
                          {player.name}
                        </h3>

                        {/* Username */}
                        <p className="text-xs text-gray-400 mb-3 truncate w-full">
                          @{player.username}
                        </p>

                        {/* Score Box */}
                        <div className={`rounded-lg px-3 py-2 mb-3 w-full ${
                          isTop3(index)
                            ? index === 0 ? 'bg-yellow-500/20 border border-yellow-500/50'
                            : index === 1 ? 'bg-gray-500/20 border border-gray-500/50'
                            : 'bg-orange-500/20 border border-orange-500/50'
                            : 'bg-white/10 border border-white/20'
                        }`}>
                          <p className={`text-lg sm:text-2xl font-black ${
                            isTop3(index)
                              ? index === 0 ? 'text-yellow-300'
                              : index === 1 ? 'text-gray-300'
                              : 'text-orange-300'
                              : 'text-purple-400'
                          }`}>
                            {player.totalScore}
                          </p>
                          <p className="text-xs text-gray-400">{player.gamesPlayed} games</p>
                        </div>

                        {/* Games indicator */}
                        <div className="w-full">
                          <div className="flex justify-center gap-1 mb-3 flex-wrap">
                            {player.scores.slice(0, 3).map((score, idx) => (
                              <span key={idx} className="text-xs bg-white/10 text-gray-300 px-2 py-0.5 rounded">
                                {score.score}
                              </span>
                            ))}
                            {player.scores.length > 3 && (
                              <span className="text-xs bg-white/10 text-gray-300 px-2 py-0.5 rounded">
                                +{player.scores.length - 3}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* View Detail button */}
                        <button className="w-full mt-auto px-2 py-1.5 text-xs sm:text-sm bg-gradient-to-r from-purple-600/80 to-pink-600/80 hover:from-purple-600 hover:to-pink-600 text-white rounded-lg font-semibold transition-all">
                          Detail
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {/* ================================================*/}
            </div>
          )}
        </main>
      </div>

      {/* Player Detail Modal - Same as before */}
      {selectedPlayer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xl bg-black/60"
          style={{ animation: 'fadeIn 0.3s ease-out' }}
          onClick={() => setSelectedPlayer(null)}
        >
          <div
            className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-y-auto border border-white/20"
            onClick={(e) => e.stopPropagation()}
            style={{ animation: 'slideUp 0.3s ease-out' }}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-600 to-pink-600 px-6 sm:px-8 py-6 sm:py-8 sticky top-0 z-10 flex items-center justify-between rounded-t-3xl">
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-white mb-1">
                  {selectedPlayer.name}
                </h2>
                <p className="text-purple-100 text-sm sm:text-base">@{selectedPlayer.username}</p>
              </div>
              <button
                onClick={() => setSelectedPlayer(null)}
                className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 transition-colors"
              >
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="p-6 sm:p-8 space-y-8">
              {/* Stats Summary */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gradient-to-br from-yellow-500/20 to-yellow-600/10 rounded-2xl p-4 sm:p-6 border border-yellow-500/30">
                  <p className="text-yellow-300 text-xs sm:text-sm font-semibold uppercase tracking-wider mb-2">Total Skor</p>
                  <p className="text-3xl sm:text-4xl font-black text-yellow-300">
                    {selectedPlayer.totalScore}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-blue-500/20 to-blue-600/10 rounded-2xl p-4 sm:p-6 border border-blue-500/30">
                  <p className="text-blue-300 text-xs sm:text-sm font-semibold uppercase tracking-wider mb-2">Permainan</p>
                  <p className="text-3xl sm:text-4xl font-black text-blue-300">
                    {selectedPlayer.gamesPlayed}
                  </p>
                </div>
              </div>

              {/* Skor Per Game */}
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-white mb-4 flex items-center gap-2">
                  <span>🎮</span> Skor Per Permainan
                </h3>
                <div className="space-y-3">
                  {selectedPlayer.scores
                    .sort((a, b) => b.score - a.score)
                    .map((score, idx) => (
                      <div
                        key={score.gameId}
                        className="bg-gradient-to-r from-gray-800/50 to-gray-700/50 hover:from-gray-700/50 hover:to-gray-600/50 rounded-xl p-4 sm:p-5 border border-white/10 flex items-center justify-between transition-all duration-300 group"
                        style={{
                          animation: `slideUp 0.3s ease-out ${0.1 + (idx * 0.05)}s both`
                        }}
                      >
                        <div>
                          <p className="text-base sm:text-lg font-bold text-white group-hover:text-pink-300 transition-colors">
                            {score.gameName}
                          </p>
                          <p className="text-xs sm:text-sm text-gray-400">
                            {new Date(score.timestamp).toLocaleDateString('id-ID')}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="bg-gradient-to-br from-pink-500 to-purple-500 rounded-xl px-4 sm:px-6 py-2 sm:py-3">
                            <p className="text-2xl sm:text-3xl font-black text-white text-center">
                              {score.score}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Achievements */}
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-white mb-4 flex items-center gap-2">
                  <span>⭐</span> Pencapaian
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {selectedPlayer.totalScore > 0 && (
                    <div className="bg-gradient-to-br from-yellow-500/20 to-yellow-600/10 rounded-xl p-4 text-center border border-yellow-500/30 transform hover:scale-105 transition-transform">
                      <p className="text-2xl mb-1">🌟</p>
                      <p className="text-xs font-bold text-yellow-300">Sudah Bermain</p>
                    </div>
                  )}
                  {selectedPlayer.gamesPlayed >= 1 && (
                    <div className="bg-gradient-to-br from-blue-500/20 to-blue-600/10 rounded-xl p-4 text-center border border-blue-500/30 transform hover:scale-105 transition-transform">
                      <p className="text-2xl mb-1">🎯</p>
                      <p className="text-xs font-bold text-blue-300">Pencapai Skor</p>
                    </div>
                  )}
                  {selectedPlayer.totalScore > 100 && (
                    <div className="bg-gradient-to-br from-purple-500/20 to-purple-600/10 rounded-xl p-4 text-center border border-purple-500/30 transform hover:scale-105 transition-transform">
                      <p className="text-2xl mb-1">💪</p>
                      <p className="text-xs font-bold text-purple-300">Power Player</p>
                    </div>
                  )}
                  {selectedPlayer.gamesPlayed >= 3 && (
                    <div className="bg-gradient-to-br from-pink-500/20 to-pink-600/10 rounded-xl p-4 text-center border border-pink-500/30 transform hover:scale-105 transition-transform">
                      <p className="text-2xl mb-1">🏆</p>
                      <p className="text-xs font-bold text-pink-300">Juara Sejati</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="bg-gray-900/50 px-6 sm:px-8 py-4 border-t border-white/10 rounded-b-3xl sticky bottom-0">
              <button
                onClick={() => setSelectedPlayer(null)}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold py-3 rounded-xl transition-all duration-300 text-sm sm:text-base"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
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

        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        .animate-pulse {
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }

        @keyframes pulse {
          0%, 100% {
            opacity: 0.5;
          }
          50% {
            opacity: 1;
          }
        }

        .animate-bounce {
          animation: bounce 1s infinite;
        }

        @keyframes bounce {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-8px);
          }
        }

        .group:hover .group-hover\:scale-110 {
          transform: scale(1.1);
        }

        .hover\:scale-102:hover {
          transform: scale(1.02);
        }

        .line-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
      `}</style>
    </div>
  );
}