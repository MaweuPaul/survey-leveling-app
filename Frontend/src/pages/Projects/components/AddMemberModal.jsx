import React, { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Mail, UserPlus, Loader2 } from 'lucide-react';
import { goInstance } from '@/services/axios';
import { useToast } from '@/Hooks/use-toast';

const AddMemberModal = ({ isOpen, onClose, projectId, onMemberAdded }) => {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedRole, setSelectedRole] = useState('viewer');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Debounced search function
  const searchUsers = useCallback(async (query) => {
    if (!query.trim() || query.trim().length < 3) {
      setSearchResults([]);
      setHasSearched(false);
      return;
    }

    setIsSearching(true);
    setHasSearched(true);
    try {
      const response = await goInstance.get(`/projects/${projectId}/members/search?email=${encodeURIComponent(query)}`);
      setSearchResults(response.data.users || []);
    } catch (error) {
      console.error('Error searching users:', error);
      // Only show error toast if it's not a generic abort
      if (error.name !== 'CanceledError') {
        toast({ title: 'Error', description: error.response?.data?.message || error.response?.data?.error || 'Failed to search users', variant: 'destructive' });
      }
    } finally {
      setIsSearching(false);
    }
  }, [projectId]);

  // Handle debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchTerm) {
        searchUsers(searchTerm);
      } else {
        setSearchResults([]);
        setHasSearched(false);
        setSelectedUser(null);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm, searchUsers]);

  const handleSubmit = async () => {
    if (!selectedRole) return;

    setIsSubmitting(true);
    try {
      if (selectedUser) {
        // Add existing user from search results
        await goInstance.post(`/projects/${projectId}/members`, {
          userId: selectedUser.id,
          role: selectedRole
        });
        toast({ title: 'Success', description: 'Member added successfully' });
      } else {
        // Invite new user by email
        // Basic email validation before inviting
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(searchTerm)) {
          toast({ title: 'Error', description: 'Please enter a valid email address to invite', variant: 'destructive' });
          setIsSubmitting(false);
          return;
        }

        await goInstance.post(`/projects/${projectId}/members/invite`, {
          email: searchTerm.trim(),
          role: selectedRole
        });
        toast({ title: 'Success', description: 'Invite sent successfully' });
      }
      
      onMemberAdded && onMemberAdded();
      handleClose();
    } catch (error) {
      console.error('Error adding/inviting member:', error);
      toast({ title: 'Error', description: error.response?.data?.message || error.response?.data?.error || 'Failed to add member', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setSearchTerm('');
    setSearchResults([]);
    setSelectedUser(null);
    setSelectedRole('viewer');
    setHasSearched(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Project Member</DialogTitle>
          <DialogDescription>
            Search for colleagues in your company or invite someone new by email.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by email..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setSelectedUser(null); // Reset selection when typing
                }}
                className="pl-9"
              />
              {isSearching && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
              )}
            </div>

            {/* Search Results Dropdown/List */}
            {!selectedUser && hasSearched && !isSearching && (
              <div className="border rounded-md mt-2 max-h-[200px] overflow-y-auto">
                {searchResults.length > 0 ? (
                  <div className="p-1">
                    {searchResults.map((user) => (
                      <div
                        key={user.id}
                        className="flex items-center gap-3 p-2 hover:bg-muted cursor-pointer rounded-sm"
                        onClick={() => setSelectedUser(user)}
                      >
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                          {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
                        </div>
                        <div className="flex-1 overflow-hidden">
                          <p className="text-sm font-medium truncate">{user.firstName} {user.lastName}</p>
                          <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                        </div>
                        <UserPlus className="h-4 w-4 text-muted-foreground" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 text-center text-sm text-muted-foreground flex flex-col items-center gap-2">
                    <Mail className="h-8 w-8 text-muted-foreground/50" />
                    <p>No colleagues found with this email.</p>
                    <p className="text-xs">You can still invite them, and they'll receive an email to join.</p>
                  </div>
                )}
              </div>
            )}

            {/* Selected User Display */}
            {selectedUser && (
              <div className="flex items-center justify-between p-3 border rounded-md bg-muted/50 mt-2">
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold">
                    {selectedUser.firstName?.charAt(0)}{selectedUser.lastName?.charAt(0)}
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <p className="text-sm font-medium truncate">{selectedUser.firstName} {selectedUser.lastName}</p>
                    <p className="text-xs text-muted-foreground truncate">{selectedUser.email}</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setSelectedUser(null)}>
                  Change
                </Button>
              </div>
            )}
          </div>

          {(selectedUser || (hasSearched && searchResults.length === 0 && searchTerm.includes('@'))) && (
            <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
              <label className="text-sm font-medium">Role</label>
              <Select value={selectedRole} onValueChange={setSelectedRole}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="viewer">Viewer (Read-only)</SelectItem>
                  <SelectItem value="editor">Editor (Can modify data)</SelectItem>
                  <SelectItem value="owner">Owner (Full access)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={!selectedRole || isSubmitting || (!selectedUser && (!searchTerm || !searchTerm.includes('@')))}
          >
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {selectedUser ? 'Add Member' : 'Send Invite'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AddMemberModal;
