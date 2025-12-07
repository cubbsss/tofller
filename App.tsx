import React, { useState, useEffect, useCallback } from 'react';
import { AppView, Profile, Match, SubscriptionTier, UserSubscription, UserProfile } from './types';
import { Navigation } from './components/Navigation';
import { ProfileCard } from './components/ProfileCard';
import { ChatScreen } from './components/ChatScreen';
import { SubscriptionScreen } from './components/SubscriptionScreen';
import { Onboarding } from './components/Onboarding';
import { EditProfile } from './components/EditProfile';
import { SettingsScreen } from './components/SettingsScreen';
import { generateProfiles } from './services/geminiService';
import { X, Heart, Search, Loader2, Crown, Settings } from 'lucide-react';

const App: React.FC = () => {
  const [currentView, setView] = useState<AppView>(AppView.DISCOVER);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentProfileIndex, setCurrentProfileIndex] = useState(0);
  const [activeChatMatch, setActiveChatMatch] = useState<Match | null>(null);
  
  // User Data
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);

  // Initialize app: Check subscription, user profile, and fetch profiles
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      
      // 1. Check User Profile (Onboarding check)
      const storedProfile = localStorage.getItem('user_profile');
      if (storedProfile) {
        setUserProfile(JSON.parse(storedProfile));
      } else {
        setView(AppView.ONBOARDING);
        setLoading(false);
        return; // Stop here if no profile
      }

      // 2. Check/Create Subscription Logic
      const storedSub = localStorage.getItem('user_subscription');
      let currentSub: UserSubscription;

      if (storedSub) {
        currentSub = JSON.parse(storedSub);
        // Check if expired logic here
      } else {
        // New User: Create 1 Month Free Trial
        const startDate = new Date();
        const expiryDate = new Date();
        expiryDate.setMonth(startDate.getMonth() + 1); 

        currentSub = {
          tier: SubscriptionTier.TRIAL,
          startDate: startDate.toISOString(),
          expiryDate: expiryDate.toISOString()
        };
        localStorage.setItem('user_subscription', JSON.stringify(currentSub));
      }
      
      setSubscription(currentSub);

      // Check access immediately
      if (new Date(currentSub.expiryDate) < new Date()) {
        setView(AppView.SUBSCRIPTION);
      }

      // 3. Fetch Content
      const fetchedProfiles = await generateProfiles(6);
      setProfiles(fetchedProfiles);
      setLoading(false);
    };
    init();
  }, []);

  const handleOnboardingComplete = async (profile: UserProfile) => {
    localStorage.setItem('user_profile', JSON.stringify(profile));
    setUserProfile(profile);
    
    // Initialize subscription if not exists
    const startDate = new Date();
    const expiryDate = new Date();
    expiryDate.setMonth(startDate.getMonth() + 1); 

    const newSub: UserSubscription = {
      tier: SubscriptionTier.TRIAL,
      startDate: startDate.toISOString(),
      expiryDate: expiryDate.toISOString()
    };
    localStorage.setItem('user_subscription', JSON.stringify(newSub));
    setSubscription(newSub);

    // Fetch profiles
    setLoading(true);
    const fetchedProfiles = await generateProfiles(6);
    setProfiles(fetchedProfiles);
    setLoading(false);

    setView(AppView.DISCOVER);
  };

  const handleUpdateProfile = (updatedProfile: UserProfile) => {
    localStorage.setItem('user_profile', JSON.stringify(updatedProfile));
    setUserProfile(updatedProfile);
    setView(AppView.PROFILE);
  };

  const handleLogout = () => {
    localStorage.removeItem('user_profile');
    localStorage.removeItem('user_subscription');
    window.location.reload();
  };

  const isSubscriptionActive = useCallback(() => {
    if (!subscription) return false;
    return new Date(subscription.expiryDate) > new Date();
  }, [subscription]);

  // Intercept view changes to check subscription
  const handleSetView = (view: AppView) => {
    if (!isSubscriptionActive()) {
      setView(AppView.SUBSCRIPTION);
      return;
    }
    setView(view);
  };

  const handleSwipe = useCallback((liked: boolean) => {
    if (!isSubscriptionActive()) {
      setView(AppView.SUBSCRIPTION);
      return;
    }

    if (liked) {
      const profile = profiles[currentProfileIndex];
      // Simulate a match logic
      const isMatch = Math.random() > 0.6;
      
      if (isMatch) {
        const newMatch: Match = {
          ...profile,
          matchedAt: new Date(),
          lastMessage: "Novo Match! Diga olá."
        };
        setMatches(prev => [newMatch, ...prev]);
        alert(`É um Match com ${profile.name}! 🎉`);
      }
    }

    setTimeout(() => {
        setCurrentProfileIndex(prev => prev + 1);
    }, 200);
  }, [profiles, currentProfileIndex, isSubscriptionActive]);

  const handleOpenChat = (match: Match) => {
    if (!isSubscriptionActive()) {
      setView(AppView.SUBSCRIPTION);
      return;
    }
    setActiveChatMatch(match);
    setView(AppView.CHAT);
  };

  const handleBackFromChat = () => {
    setActiveChatMatch(null);
    setView(AppView.MATCHES);
  };

  const handleSubscribe = (tier: SubscriptionTier) => {
    setLoading(true);
    setTimeout(() => {
      const startDate = new Date();
      const expiryDate = new Date();

      if (tier === SubscriptionTier.BASIC) expiryDate.setMonth(startDate.getMonth() + 3);
      if (tier === SubscriptionTier.PREMIUM) expiryDate.setMonth(startDate.getMonth() + 6);
      if (tier === SubscriptionTier.VIP) expiryDate.setMonth(startDate.getMonth() + 12);

      const newSub: UserSubscription = {
        tier,
        startDate: startDate.toISOString(),
        expiryDate: expiryDate.toISOString()
      };

      setSubscription(newSub);
      localStorage.setItem('user_subscription', JSON.stringify(newSub));
      setLoading(false);
      setView(AppView.DISCOVER);
      alert("Subscrição ativada com sucesso!");
    }, 1500);
  };

  const renderDiscover = () => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-gray-400">
          <Loader2 size={48} className="animate-spin mb-4 text-brand-500" />
          <p>A procurar pessoas...</p>
        </div>
      );
    }

    if (currentProfileIndex >= profiles.length) {
      return (
        <div className="flex flex-col items-center justify-center h-full px-6 text-center animate-fade-in">
          <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-6">
            <Search size={40} className="text-gray-400" />
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Não há mais perfis</h2>
          <p className="text-gray-500 mb-8">Volte mais tarde para ver novas pessoas.</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-8 py-3 bg-brand-500 text-white rounded-full font-bold shadow-lg hover:bg-brand-600 transition-transform active:scale-95"
          >
            Recarregar
          </button>
        </div>
      );
    }

    const currentProfile = profiles[currentProfileIndex];

    return (
      <div className="flex flex-col h-full relative animate-fade-in">
        {/* Top Bar */}
        <div className="h-14 flex items-center justify-between px-4 bg-transparent absolute top-0 w-full z-20">
            <h1 className="text-2xl font-bold text-brand-500 drop-shadow-md bg-white/50 backdrop-blur-sm px-2 rounded-lg">Encontro MZ</h1>
            {subscription?.tier === SubscriptionTier.TRIAL && (
              <span className="bg-brand-500 text-white text-[10px] px-2 py-1 rounded-full font-bold shadow-md">
                1 Mês Grátis
              </span>
            )}
             {subscription?.tier === SubscriptionTier.VIP && (
              <span className="bg-accent-500 text-black text-[10px] px-2 py-1 rounded-full font-bold shadow-md flex items-center gap-1">
                <Crown size={10} fill="currentColor" /> VIP
              </span>
            )}
        </div>

        {/* Card Container */}
        <div className="flex-1 p-4 pb-24 pt-16 flex items-center justify-center overflow-hidden">
          <ProfileCard profile={currentProfile} className="shadow-2xl border border-gray-100" />
        </div>

        {/* Action Buttons */}
        <div className="absolute bottom-24 left-0 right-0 flex justify-center items-center gap-8 z-30">
          <button 
            onClick={() => handleSwipe(false)}
            className="w-16 h-16 bg-black rounded-full shadow-xl flex items-center justify-center text-white border border-gray-800 hover:bg-gray-800 hover:scale-110 transition-all duration-200"
          >
            <X size={32} strokeWidth={3} />
          </button>
          
          <button 
            onClick={() => handleSwipe(true)}
            className="w-16 h-16 bg-brand-500 rounded-full shadow-xl flex items-center justify-center text-white border-4 border-white hover:bg-brand-600 hover:scale-110 transition-all duration-200 shadow-brand-500/30"
          >
            <Heart size={32} fill="currentColor" />
          </button>
        </div>
      </div>
    );
  };

  const renderMatches = () => {
    return (
      <div className="flex flex-col h-full bg-white pb-20 animate-fade-in">
        <div className="px-6 pt-6 pb-2">
          <h1 className="text-2xl font-bold text-gray-800">Mensagens</h1>
        </div>

        {matches.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 opacity-60">
            <Heart size={48} className="text-gray-300 mb-4" />
            <p className="text-lg font-medium text-gray-600">Ainda sem matches</p>
            <p className="text-sm text-gray-400">Continue a dar like para encontrar alguém especial!</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            {/* Horizontal New Matches Scroll */}
            <div className="px-6 py-4 border-b border-gray-50">
                <p className="text-xs font-bold text-brand-500 uppercase tracking-wide mb-3">Novos Matches</p>
                <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
                    {matches.map(match => (
                        <div key={match.id} className="flex flex-col items-center min-w-[70px] cursor-pointer" onClick={() => handleOpenChat(match)}>
                             <img 
                                src={`https://picsum.photos/seed/${match.id}/150/150`} 
                                alt={match.name} 
                                className="w-16 h-16 rounded-full object-cover border-2 border-brand-500 p-0.5 transition-transform hover:scale-105"
                            />
                            <span className="text-xs font-medium mt-1 text-gray-700 truncate w-full text-center">{match.name}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Message List */}
            <div className="px-4 py-2">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2 px-2">Conversas</p>
                {matches.map(match => (
                    <div 
                        key={match.id} 
                        onClick={() => handleOpenChat(match)}
                        className="flex items-center p-3 hover:bg-gray-50 rounded-xl cursor-pointer transition-colors"
                    >
                         <div className="relative">
                            <img 
                                src={`https://picsum.photos/seed/${match.id}/150/150`} 
                                alt={match.name} 
                                className="w-14 h-14 rounded-full object-cover"
                            />
                            <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-brand-500 border-2 border-white rounded-full"></span>
                        </div>
                        <div className="ml-4 flex-1 border-b border-gray-100 pb-3 mb-1">
                            <div className="flex justify-between items-baseline">
                                <h3 className="font-bold text-gray-800 text-base">{match.name}</h3>
                                <span className="text-xs text-gray-400">Hoje</span>
                            </div>
                            <p className="text-sm text-gray-500 truncate mt-0.5">{match.lastMessage}</p>
                        </div>
                    </div>
                ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderProfile = () => {
    if (!userProfile) return null;

    let daysRemaining = 0;
    if (subscription) {
      const now = new Date();
      const expiry = new Date(subscription.expiryDate);
      daysRemaining = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    }

    return (
      <div className="h-full flex flex-col items-center justify-start bg-gray-50 p-6 pb-24 overflow-y-auto animate-fade-in">
        <div className="w-32 h-32 rounded-full bg-gray-200 overflow-hidden border-4 border-white shadow-lg mb-4 relative mt-4">
             <img 
                src={userProfile.imageUrl || `https://ui-avatars.com/api/?name=${userProfile.name}&background=00966E&color=fff`} 
                alt="Me" 
                className="w-full h-full object-cover" 
             />
        </div>
        <h2 className="text-2xl font-bold text-gray-800">{userProfile.name}, {userProfile.age}</h2>
        <p className="text-gray-500 mb-6 flex items-center gap-1">
             {userProfile.location}
        </p>
        
        {/* Subscription Card */}
        <div className="w-full bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-6 relative overflow-hidden transition-transform hover:scale-[1.01] active:scale-[0.99] cursor-pointer" onClick={() => setView(AppView.SUBSCRIPTION)}>
          <div className="absolute top-0 left-0 w-1 h-full bg-brand-500"></div>
          <div className="flex justify-between items-center mb-2">
             <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">O meu plano</span>
             {subscription?.tier === SubscriptionTier.VIP && <Crown size={16} className="text-accent-500" fill="currentColor"/>}
          </div>
          <div className="flex justify-between items-end">
             <div>
                <h3 className="text-lg font-bold text-gray-800">
                  {subscription?.tier === SubscriptionTier.TRIAL ? 'Período Grátis' : 
                   subscription?.tier === SubscriptionTier.BASIC ? 'Básico' :
                   subscription?.tier === SubscriptionTier.PREMIUM ? 'Premium' :
                   subscription?.tier === SubscriptionTier.VIP ? 'VIP' : 'Expirado'}
                </h3>
                <p className={`text-xs font-medium ${daysRemaining < 5 ? 'text-red-500' : 'text-green-600'}`}>
                  {daysRemaining > 0 ? `${daysRemaining} dias restantes` : 'Expirado'}
                </p>
             </div>
             <div 
              className="px-4 py-2 bg-brand-50 text-brand-600 rounded-lg text-xs font-bold hover:bg-brand-100 transition-colors"
             >
               {daysRemaining > 0 ? 'Melhorar Plano' : 'Renovar'}
             </div>
          </div>
        </div>

        <div className="w-full space-y-3">
             <button 
                onClick={() => setView(AppView.SETTINGS)}
                className="w-full py-4 bg-white rounded-xl shadow-sm font-medium text-gray-700 flex justify-between px-6 items-center hover:bg-gray-50 transition-colors"
             >
                <div className="flex items-center gap-3">
                  <Settings size={20} className="text-gray-400" />
                  <span>Definições</span>
                </div>
                <span className="text-gray-300">›</span>
             </button>

             <button 
                onClick={() => setView(AppView.EDIT_PROFILE)}
                className="w-full py-4 bg-white rounded-xl shadow-sm font-medium text-gray-700 flex justify-between px-6 items-center hover:bg-gray-50 transition-colors"
             >
                <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full border border-gray-300 flex items-center justify-center">
                        <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                    </div>
                    <span>Editar Perfil</span>
                </div>
                <span className="text-gray-300">›</span>
             </button>
        </div>
        
        <div className="mt-8 text-center pb-4">
            <p className="text-[10px] text-gray-300">Encontro MZ v2.0.0</p>
        </div>
      </div>
    );
  };

  // Main container logic
  return (
    <div className="h-[100dvh] w-full bg-gray-100 flex items-center justify-center">
      {/* Mobile Frame Container */}
      <div className="w-full h-full max-w-md bg-white sm:h-[90vh] sm:rounded-3xl sm:shadow-2xl overflow-hidden relative flex flex-col">
        
        {/* Main Content Area */}
        <div className="flex-1 overflow-hidden relative bg-gray-50">
          
          {currentView === AppView.ONBOARDING && (
            <div className="absolute inset-0 z-50 bg-white">
               <Onboarding onComplete={handleOnboardingComplete} />
            </div>
          )}

          {currentView === AppView.DISCOVER && renderDiscover()}
          {currentView === AppView.MATCHES && renderMatches()}
          {currentView === AppView.PROFILE && renderProfile()}
          
          {currentView === AppView.CHAT && activeChatMatch && (
            <div className="absolute inset-0 z-50 bg-white">
                <ChatScreen match={activeChatMatch} onBack={handleBackFromChat} />
            </div>
          )}

          {currentView === AppView.SUBSCRIPTION && subscription && (
            <div className="absolute inset-0 z-50 bg-white">
               <SubscriptionScreen 
                  currentTier={subscription.tier} 
                  onSubscribe={handleSubscribe} 
                  isExpired={!isSubscriptionActive()}
                  onClose={isSubscriptionActive() ? () => setView(AppView.DISCOVER) : undefined}
               />
            </div>
          )}

           {currentView === AppView.EDIT_PROFILE && userProfile && (
            <div className="absolute inset-0 z-50 bg-white">
               <EditProfile 
                  currentProfile={userProfile} 
                  onSave={handleUpdateProfile}
                  onCancel={() => setView(AppView.PROFILE)}
               />
            </div>
          )}

          {currentView === AppView.SETTINGS && (
            <div className="absolute inset-0 z-50 bg-white">
               <SettingsScreen 
                  onBack={() => setView(AppView.PROFILE)}
                  onLogout={handleLogout}
               />
            </div>
          )}

        </div>

        {/* Navigation - Logic to hide nav bar during full screen modes */}
        {![AppView.CHAT, AppView.SUBSCRIPTION, AppView.ONBOARDING, AppView.EDIT_PROFILE, AppView.SETTINGS].includes(currentView) && (
          <Navigation 
            currentView={currentView} 
            setView={handleSetView} 
            matchesCount={matches.length} 
          />
        )}
      </div>
    </div>
  );
};

export default App;