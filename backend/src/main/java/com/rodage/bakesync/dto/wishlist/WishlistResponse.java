package com.rodage.bakesync.dto.wishlist;

import java.util.List;

public record WishlistResponse(List<WishlistItemResponse> items, Integer itemCount) {
}
