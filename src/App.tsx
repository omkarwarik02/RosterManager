import { useEffect } from 'react'
import { supabase } from './lib/supabase'


export default function App(){
  useEffect(()=> {
    supabase.from('pods').select('*').then(({ data, error }) => console.log(data, error))
  },[])

  return <h1 className='text-3xl font-bold p-8'>Roster Manager</h1>
}