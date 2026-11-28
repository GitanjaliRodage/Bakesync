package com.rodage.bakesync.dto.wishlist;

import java.math.BigDecimal;

public record WishlistItemResponse(Long id,
                                   Long productId,
                                   String productName,
                                   String slug,
                                   BigDecimal startingPrice,
                                   boolean active) {
}
