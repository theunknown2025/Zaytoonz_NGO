import { supabase } from '@/app/lib/supabase';
import { buildOpportunityAbsoluteUrl } from '@/app/lib/opportunityPaths';

/**
 * Interface for publish status
 */
export interface PublishStatus {
  isPublished: boolean;
  publishedAt?: string;
  slug?: string;
  publicUrl?: string;
}

/**
 * Checks if code is running in browser environment
 */
const isBrowser = () => {
  return typeof window !== 'undefined';
};

/**
 * Publishes an opportunity by generating a slug based on its title
 * @param opportunityId The ID of the opportunity to publish
 * @returns Status object with success flag and the public URL
 */
export const publishOpportunity = async (opportunityId: string): Promise<{ success: boolean; publicUrl?: string; errorMessage?: string }> => {
  try {
    // Get the opportunity description to access its title
    const { data: description, error: descriptionError } = await supabase
      .from('opportunity_description')
      .select('title')
      .eq('opportunity_id', opportunityId)
      .maybeSingle();
    
    if (descriptionError) {
      console.error('Error fetching opportunity description:', descriptionError);
      return { 
        success: false, 
        errorMessage: 'Error fetching opportunity details' 
      };
    }
    
    // If no description found, get the title from the opportunities table
    let title = '';
    if (!description || !description.title) {
      const { data: opportunity, error: opportunityError } = await supabase
        .from('opportunities')
        .select('title')
        .eq('id', opportunityId)
        .single();
      
      if (opportunityError || !opportunity) {
        return { 
          success: false, 
          errorMessage: 'Opportunity not found' 
        };
      }
      
      title = opportunity.title;
    } else {
      title = description.title;
    }

    // Generate a slug for the opportunity
    const slug = generateSlug(title) + '-' + Date.now().toString().substring(7);

    let organization: string | undefined;
    try {
      const { data: oppRow } = await supabase
        .from('opportunities')
        .select('user_id')
        .eq('id', opportunityId)
        .maybeSingle();
      if (oppRow?.user_id) {
        const { data: profile } = await supabase
          .from('ngo_profile')
          .select('name')
          .eq('user_id', oppRow.user_id)
          .maybeSingle();
        organization = profile?.name || undefined;
      }
    } catch {
      // optional enrichment for pretty URL
    }

    const publicUrl = buildOpportunityAbsoluteUrl({
      id: opportunityId,
      title,
      organization,
    });
    
    // Store the slug in local storage only if in browser environment
    if (isBrowser()) {
      try {
        // Get existing published opportunities from storage
        const existingPublished = JSON.parse(localStorage.getItem('publishedOpportunities') || '{}');
        
        // Add/update this opportunity
        existingPublished[opportunityId] = {
          slug: slug,
          publishedAt: new Date().toISOString(),
          publicUrl,
        };
        
        // Save back to storage
        localStorage.setItem('publishedOpportunities', JSON.stringify(existingPublished));
      } catch (storageError) {
        console.warn('Could not save to local storage:', storageError);
        // Continue anyway since this is just for tracking
      }
    }
    
    return { 
      success: true, 
      publicUrl,
    };
  } catch (error: any) {
    console.error('Error publishing opportunity:', error);
    return { 
      success: false, 
      errorMessage: error.message || 'An error occurred while publishing' 
    };
  }
};

/**
 * Gets the publish status of an opportunity from local storage
 * @param opportunityId The ID of the opportunity to check
 * @returns Publish status object
 */
export const getPublishStatus = async (opportunityId: string): Promise<PublishStatus> => {
  try {
    // Only access localStorage in browser environment
    if (isBrowser()) {
      // Check local storage for published status
      const publishedOpportunities = JSON.parse(localStorage.getItem('publishedOpportunities') || '{}');
      const opportunityData = publishedOpportunities[opportunityId];
      
      if (!opportunityData) {
        return { isPublished: false };
      }
      
      return {
        isPublished: true,
        publishedAt: opportunityData.publishedAt,
        slug: opportunityData.slug,
        publicUrl:
          opportunityData.publicUrl ||
          buildOpportunityAbsoluteUrl({ id: opportunityId, title: opportunityData.slug }),
      };
    }
    
    // Default return for server environment
    return { isPublished: false };
  } catch (error) {
    console.error('Error getting publish status:', error);
    return { isPublished: false };
  }
};

/**
 * Generate a URL-friendly slug from a string
 * @param str The string to convert to a slug
 * @returns The slug
 */
const generateSlug = (str: string): string => {
  return str
    .toLowerCase()
    .replace(/[^\w\s-]/g, '') // Remove non-word chars
    .replace(/[\s_-]+/g, '-') // Replace spaces and underscores with hyphens
    .replace(/^-+|-+$/g, '') // Remove leading/trailing hyphens
    .substring(0, 60); // Limit length
}; 