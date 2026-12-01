import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { LIBRARY_CHANGE_EVENT, loadLibraryState, saveLibraryState, type LibraryState } from '../services/libraryStorage'

export function useLibraryState() {
  const [library, setLibrary] = useState(loadLibraryState)

  useEffect(() => {
    function syncLibrary(event: Event) {
      if (event.type === 'storage' && (event as StorageEvent).key !== 'sachstore_library_state_v1') return
      setLibrary(loadLibraryState())
    }

    window.addEventListener(LIBRARY_CHANGE_EVENT, syncLibrary)
    window.addEventListener('storage', syncLibrary)
    return () => {
      window.removeEventListener(LIBRARY_CHANGE_EVENT, syncLibrary)
      window.removeEventListener('storage', syncLibrary)
    }
  }, [])

  function commitLibrary(next: LibraryState) {
    try {
      saveLibraryState(next)
    } catch (error) {
      console.error('Không thể lưu dữ liệu thư viện.', error)
      toast.error('Không thể lưu dữ liệu thư viện trên thiết bị này.')
      return false
    }

    setLibrary(next)
    return true
  }

  return { library, commitLibrary }
}
